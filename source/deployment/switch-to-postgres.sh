#!/bin/bash
# تشغيل قبل البناء للنشر - يبدّل schema من SQLite إلى PostgreSQL
cd "$(dirname "$0")/../backend/prisma"
cp schema.prisma schema.prisma.bak
sed -i.bak 's/provider = "sqlite"/provider = "postgresql"/' schema.prisma
echo "تم التبديل إلى PostgreSQL"
