import fs from 'fs';
import path from 'path';
import prisma from '../../config/database';
import { parsePagination } from '../../utils/helpers';
import { Prisma } from '@prisma/client';
import { env } from '../../config/env';

const COMPLETED_ORDER_STATUSES = ['completed', 'COMPLETED', 'APPROVED'];

function sanitizeProductForPublic<T extends { fileUrl?: string | null }>(product: T): Omit<T, 'fileUrl'> {
  const { fileUrl: _omit, ...rest } = product;
  return rest;
}

export const marketplaceService = {
  sanitizeProductForPublic,

  async userHasProductAccess(userId: string, productId: string): Promise<boolean> {
    const completedProductOrder = await prisma.productOrder.findFirst({
      where: {
        userId,
        productId,
        status: { in: COMPLETED_ORDER_STATUSES },
      },
      select: { id: true },
    });
    if (completedProductOrder) return true;

    const paidOrderLine = await prisma.orderItem.findFirst({
      where: {
        productId,
        order: {
          userId,
          status: { in: ['COMPLETED', 'completed'] },
        },
      },
      select: { id: true },
    });
    return !!paidOrderLine;
  },

  async getDownloadForUser(userId: string, productId: string) {
    const product = await prisma.product.findUnique({
      where: { id: productId, status: 'active' },
      select: { id: true, type: true, fileUrl: true, title: true },
    });
    if (!product) return null;
    if (product.type !== 'DIGITAL') {
      throw Object.assign(new Error('This product is not a digital download'), { statusCode: 400 });
    }
    if (!product.fileUrl?.trim()) {
      throw Object.assign(new Error('No file available for this product'), { statusCode: 404 });
    }

    const hasAccess = await this.userHasProductAccess(userId, productId);
    if (!hasAccess) {
      throw Object.assign(new Error('Purchase required to download this file'), { statusCode: 403 });
    }

    return {
      fileUrl: product.fileUrl,
      title: product.title,
      localPath: resolveLocalUploadPath(product.fileUrl),
    };
  },

  async listProducts(query: Record<string, unknown>) {
    const { page, limit, skip } = parsePagination(query);
    const type = query.type as string | undefined;
    const category = query.category as string | undefined;
    const search = query.search as string | undefined;

    const where: Prisma.ProductWhereInput = { status: 'active' };

    if (type) where.type = type as 'DIGITAL' | 'PHYSICAL';
    if (category) where.category = category;
    if (search) {
      where.OR = [
        { title: { contains: search } },
        { titleAr: { contains: search } },
        { description: { contains: search } },
      ];
    }

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          seller: {
            select: { id: true, name: true },
          },
        },
      }),
      prisma.product.count({ where }),
    ]);

    return {
      data: products.map((p) => sanitizeProductForPublic(p)),
      total,
      page,
      limit,
    };
  },

  async getProduct(id: string) {
    const product = await prisma.product.findUnique({
      where: { id, status: 'active' },
      include: {
        seller: {
          select: { id: true, name: true, avatar: true },
        },
      },
    });
    if (!product) return null;
    return sanitizeProductForPublic(product);
  },

  async createProduct(
    sellerId: string,
    data: {
      title: string;
      titleAr?: string;
      description?: string;
      price: number;
      type?: 'DIGITAL' | 'PHYSICAL';
      category?: string;
      thumbnail?: string;
      fileUrl?: string;
      stock?: number;
    }
  ) {
    return prisma.product.create({
      data: {
        sellerId,
        title: data.title,
        titleAr: data.titleAr,
        description: data.description,
        price: data.price,
        type: data.type ?? 'DIGITAL',
        category: data.category,
        thumbnail: data.thumbnail,
        fileUrl: data.fileUrl,
        stock: data.stock,
      },
      include: {
        seller: { select: { id: true, name: true } },
      },
    });
  },

  async updateProduct(
    id: string,
    sellerId: string,
    userRole: string,
    data: Partial<{
      title: string;
      titleAr: string;
      description: string;
      price: number;
      type: 'DIGITAL' | 'PHYSICAL';
      category: string;
      thumbnail: string;
      fileUrl: string;
      stock: number;
      status: string;
    }>
  ) {
    const product = await prisma.product.findUnique({
      where: { id },
      select: { sellerId: true },
    });
    if (!product) return null;
    if (product.sellerId !== sellerId && userRole !== 'ADMIN') return null;

    return prisma.product.update({
      where: { id },
      data,
      include: {
        seller: { select: { id: true, name: true } },
      },
    });
  },

  async deleteProduct(id: string, sellerId: string, userRole: string) {
    const product = await prisma.product.findUnique({
      where: { id },
      select: { sellerId: true },
    });
    if (!product) return null;
    if (product.sellerId !== sellerId && userRole !== 'ADMIN') return null;

    await prisma.product.update({
      where: { id },
      data: { status: 'inactive' },
    });
    return true;
  },

  async orderProduct(
    productId: string,
    userId: string,
    quantity: number,
    address?: Record<string, unknown>
  ) {
    const product = await prisma.product.findUnique({
      where: { id: productId, status: 'active' },
    });
    if (!product) return null;

    const unitPrice = product.price ?? 0;
    if (unitPrice > 0) {
      throw Object.assign(
        new Error('Paid products must be purchased through checkout'),
        { statusCode: 400 }
      );
    }

    if (product.type === 'PHYSICAL') {
      if (product.stock !== null && product.stock < quantity) return null;
      await prisma.product.update({
        where: { id: productId },
        data: { stock: { decrement: quantity } },
      });
    }

    if (product.type === 'DIGITAL' && !product.fileUrl?.trim()) {
      throw Object.assign(new Error('Digital product file is not configured'), { statusCode: 400 });
    }

    const total = unitPrice * quantity;

    return prisma.productOrder.create({
      data: {
        productId,
        userId,
        quantity,
        total,
        status: 'completed',
        address: address ? JSON.stringify(address) : undefined,
      },
      include: {
        product: {
          select: { id: true, title: true, price: true, type: true },
        },
      },
    });
  },

  async listMyProducts(sellerId: string, query: Record<string, unknown>) {
    const { page, limit, skip } = parsePagination(query);

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where: { sellerId },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.product.count({ where: { sellerId } }),
    ]);

    return { data: products, total, page, limit };
  },

  async listMyOrders(userId: string, query: Record<string, unknown>) {
    const { page, limit, skip } = parsePagination(query);

    const [orders, total] = await Promise.all([
      prisma.productOrder.findMany({
        where: { userId },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          product: {
            select: { id: true, title: true, thumbnail: true, price: true, type: true },
          },
        },
      }),
      prisma.productOrder.count({ where: { userId } }),
    ]);

    return { data: orders, total, page, limit };
  },
};

function resolveLocalUploadPath(fileUrl: string): string | null {
  const trimmed = fileUrl.trim();
  if (!trimmed || trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('data:')) {
    return null;
  }
  const rel = trimmed.replace(/^\/?uploads\//, '').replace(/^uploads\//, '');
  const uploadRoot = path.resolve(env.uploadDir || './uploads');
  const full = path.join(uploadRoot, rel);
  if (!full.startsWith(uploadRoot)) return null;
  if (!fs.existsSync(full)) return null;
  return full;
}

export function guessDownloadFilename(fileUrl: string, title: string): string {
  if (fileUrl.startsWith('data:')) {
    const mime = fileUrl.slice(5, fileUrl.indexOf(';')) || 'application/octet-stream';
    const ext = mime.includes('pdf') ? '.pdf' : mime.includes('zip') ? '.zip' : '';
    return `${title.replace(/[^\w.-]+/g, '_') || 'download'}${ext}`;
  }
  try {
    const u = new URL(fileUrl.startsWith('http') ? fileUrl : `http://x${fileUrl}`);
    const base = path.basename(u.pathname);
    if (base && base !== '/') return base;
  } catch {
    const base = path.basename(fileUrl);
    if (base && base !== '/') return base;
  }
  return `${title.replace(/[^\w.-]+/g, '_') || 'download'}.bin`;
}
