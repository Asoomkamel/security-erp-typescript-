# Build Fix v1.0.2

This update fixes the seven TypeScript build errors reported by NestJS:

1. Loads Express and Multer ambient types explicitly.
2. Replaces narrow enum-array `includes()` checks with safe explicit comparisons.
3. Keeps ApexCharts 3.54.1 paired with react-apexcharts 1.4.1.
4. Uses host PostgreSQL port 5433 in the full clean distribution.

The patch archive only replaces TypeScript/configuration files and does not touch:
- apps/api/.env
- docker-compose.yml
- PostgreSQL data
- Redis data
- MinIO data

After applying the patch:

```powershell
npm run build:api
npm run build
```
