import { Response } from 'express';
import { AuthRequest } from '../../middleware/auth';
import { ApiResponse } from '../../utils/apiResponse';
import { marketplaceService, guessDownloadFilename } from './marketplace.service';

function handleServiceError(res: Response, err: unknown, fallback: string) {
  const e = err as { statusCode?: number; message?: string };
  const status = e.statusCode || 500;
  const message = e.message || fallback;
  if (status === 400) return ApiResponse.badRequest(res, message);
  if (status === 401) return ApiResponse.unauthorized(res, message);
  if (status === 403) return ApiResponse.forbidden(res, message);
  if (status === 404) return ApiResponse.notFound(res, message);
  console.error(fallback, err);
  return ApiResponse.error(res, fallback, 500);
}

export const marketplaceController = {
  async listProducts(req: AuthRequest, res: Response) {
    try {
      const result = await marketplaceService.listProducts(req.query);
      return ApiResponse.paginated(res, result.data, result.total, result.page, result.limit);
    } catch (err) {
      return ApiResponse.error(res, 'Failed to list products', 500);
    }
  },

  async getProduct(req: AuthRequest, res: Response) {
    try {
      const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      const product = await marketplaceService.getProduct(id);
      if (!product) return ApiResponse.notFound(res, 'Product not found');
      return ApiResponse.success(res, product);
    } catch (err) {
      return ApiResponse.error(res, 'Failed to get product', 500);
    }
  },

  async downloadProduct(req: AuthRequest, res: Response) {
    try {
      if (!req.user) return ApiResponse.unauthorized(res);
      const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      const download = await marketplaceService.getDownloadForUser(req.user.id, id);
      if (!download) return ApiResponse.notFound(res, 'Product not found');

      const filename = guessDownloadFilename(download.fileUrl, download.title);

      if (download.localPath) {
        return res.download(download.localPath, filename);
      }

      if (download.fileUrl.startsWith('http://') || download.fileUrl.startsWith('https://')) {
        return res.redirect(download.fileUrl);
      }

      if (download.fileUrl.startsWith('data:')) {
        const match = download.fileUrl.match(/^data:([^;]+);base64,(.+)$/);
        if (!match) return ApiResponse.badRequest(res, 'Invalid file data');
        const buffer = Buffer.from(match[2], 'base64');
        res.setHeader('Content-Type', match[1]);
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        return res.send(buffer);
      }

      return ApiResponse.notFound(res, 'File not found on server');
    } catch (err) {
      return handleServiceError(res, err, 'Failed to download product');
    }
  },

  async createProduct(req: AuthRequest, res: Response) {
    try {
      if (!req.user) return ApiResponse.unauthorized(res);
      const product = await marketplaceService.createProduct(req.user.id, req.body);
      return ApiResponse.created(res, product, 'Product created');
    } catch (err) {
      return ApiResponse.error(res, 'Failed to create product', 500);
    }
  },

  async updateProduct(req: AuthRequest, res: Response) {
    try {
      if (!req.user) return ApiResponse.unauthorized(res);
      const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      const product = await marketplaceService.updateProduct(
        id,
        req.user.id,
        req.user.role,
        req.body
      );
      if (!product) return ApiResponse.notFound(res, 'Product not found');
      return ApiResponse.success(res, product, 'Product updated');
    } catch (err) {
      return ApiResponse.error(res, 'Failed to update product', 500);
    }
  },

  async deleteProduct(req: AuthRequest, res: Response) {
    try {
      if (!req.user) return ApiResponse.unauthorized(res);
      const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      const result = await marketplaceService.deleteProduct(id, req.user.id, req.user.role);
      if (!result) return ApiResponse.notFound(res, 'Product not found');
      return ApiResponse.success(res, null, 'Product deleted');
    } catch (err) {
      return ApiResponse.error(res, 'Failed to delete product', 500);
    }
  },

  async orderProduct(req: AuthRequest, res: Response) {
    try {
      if (!req.user) return ApiResponse.unauthorized(res);
      const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      const { quantity = 1, address } = req.body;
      const order = await marketplaceService.orderProduct(id, req.user.id, quantity, address);
      if (!order) return ApiResponse.notFound(res, 'Product not found or out of stock');
      return ApiResponse.created(res, order, 'Order placed');
    } catch (err) {
      return handleServiceError(res, err, 'Failed to place order');
    }
  },

  async listMyProducts(req: AuthRequest, res: Response) {
    try {
      if (!req.user) return ApiResponse.unauthorized(res);
      const result = await marketplaceService.listMyProducts(req.user.id, req.query);
      return ApiResponse.paginated(res, result.data, result.total, result.page, result.limit);
    } catch (err) {
      return ApiResponse.error(res, 'Failed to list products', 500);
    }
  },

  async listMyOrders(req: AuthRequest, res: Response) {
    try {
      if (!req.user) return ApiResponse.unauthorized(res);
      const result = await marketplaceService.listMyOrders(req.user.id, req.query);
      return ApiResponse.paginated(res, result.data, result.total, result.page, result.limit);
    } catch (err) {
      return ApiResponse.error(res, 'Failed to list orders', 500);
    }
  },
};
