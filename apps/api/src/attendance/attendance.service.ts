import { BadRequestException, Injectable } from '@nestjs/common';
import { AttendanceImportStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import ExcelJS from 'exceljs';
import { Readable } from 'stream';
import { UploadAttendanceDto } from './attendance.dto';

@Injectable()
export class AttendanceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  list(branchId: string) {
    return this.prisma.attendanceImport.findMany({
      where: { branchId },
      include: { _count: { select: { records: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async upload(branchId: string, file: Express.Multer.File, dto: UploadAttendanceDto) {
    if (!file) throw new BadRequestException('An Excel or CSV file is required.');
    const lower = file.originalname.toLowerCase();
    if (!lower.endsWith('.xlsx') && !lower.endsWith('.csv')) {
      throw new BadRequestException('Only .xlsx and .csv files are supported.');
    }

    const workbook = new ExcelJS.Workbook();
    if (lower.endsWith('.csv')) {
      await workbook.csv.read(Readable.from(file.buffer));
    } else {
      const excelBuffer = file.buffer as unknown as Parameters<typeof workbook.xlsx.load>[0];
      await workbook.xlsx.load(excelBuffer);
    }
    const sheet = workbook.worksheets[0];
    if (!sheet) throw new BadRequestException('The uploaded workbook does not contain a worksheet.');

    const headers = new Map<string, number>();
    sheet.getRow(1).eachCell((cell, col) => {
      headers.set(String(cell.value ?? '').trim().toLowerCase(), col);
    });
    const employeeCol = headers.get('employee_no') ?? headers.get('employee no') ?? headers.get('رقم الموظف');
    const dateCol = headers.get('date') ?? headers.get('work_date') ?? headers.get('التاريخ');
    if (!employeeCol || !dateCol) {
      throw new BadRequestException('Required columns: employee_no and date.');
    }

    const stored = await this.storage.put(
      `attendance/${Date.now()}-${file.originalname}`,
      file.buffer,
      file.mimetype || 'application/octet-stream',
    );

    const workers = await this.prisma.worker.findMany({
      where: { branchId },
      select: { id: true, employeeNo: true },
    });
    const workersByNo = new Map(workers.map((worker) => [worker.employeeNo, worker.id]));
    const records: Prisma.AttendanceRecordCreateManyInput[] = [];
    const errors: Array<{ row: number; message: string }> = [];

    for (let rowNo = 2; rowNo <= sheet.rowCount; rowNo += 1) {
      const row = sheet.getRow(rowNo);
      const employeeNo = String(row.getCell(employeeCol).value ?? '').trim();
      const rawDate = row.getCell(dateCol).value;
      if (!employeeNo && !rawDate) continue;
      const date = rawDate instanceof Date ? rawDate : new Date(String(rawDate));
      const workerId = workersByNo.get(employeeNo);
      const validationError = !employeeNo
        ? 'Missing employee number.'
        : Number.isNaN(date.getTime())
          ? 'Invalid date.'
          : !workerId
            ? 'Employee number is not registered.'
            : undefined;
      if (validationError) errors.push({ row: rowNo, message: validationError });

      const checkInCol = headers.get('check_in') ?? headers.get('check in') ?? headers.get('دخول');
      const checkOutCol = headers.get('check_out') ?? headers.get('check out') ?? headers.get('خروج');
      const overtimeCol = headers.get('overtime_hours') ?? headers.get('overtime') ?? headers.get('إضافي');

      records.push({
        attendanceImportId: '',
        workerId,
        employeeNo,
        workDate: Number.isNaN(date.getTime()) ? new Date(dto.periodStart) : date,
        checkIn: checkInCol ? this.parseDateTime(row.getCell(checkInCol).value, date) : null,
        checkOut: checkOutCol ? this.parseDateTime(row.getCell(checkOutCol).value, date) : null,
        overtimeHours: overtimeCol ? Number(row.getCell(overtimeCol).value ?? 0) : 0,
        validationError,
        rawData: {
          row: rowNo,
          values: JSON.parse(JSON.stringify(row.values)) as Prisma.InputJsonValue,
        },
      });
    }

    const imported = await this.prisma.$transaction(async (tx) => {
      const attendanceImport = await tx.attendanceImport.create({
        data: {
          branchId,
          fileName: file.originalname,
          storageKey: stored.key,
          sourceSystem: dto.sourceSystem,
          periodStart: new Date(dto.periodStart),
          periodEnd: new Date(dto.periodEnd),
          totalRows: records.length,
          validRows: records.length - errors.length,
          errorRows: errors.length,
          status: errors.length ? AttendanceImportStatus.HAS_ERRORS : AttendanceImportStatus.READY,
          validationLog: errors,
        },
      });
      if (records.length) {
        await tx.attendanceRecord.createMany({
          data: records.map((record) => ({ ...record, attendanceImportId: attendanceImport.id })),
        });
      }
      return attendanceImport;
    });

    return { ...imported, errors };
  }

  async approve(branchId: string, id: string) {
    const attendanceImport = await this.prisma.attendanceImport.findFirst({ where: { id, branchId } });
    if (!attendanceImport) throw new BadRequestException('Attendance import not found.');
    if (attendanceImport.errorRows > 0) {
      throw new BadRequestException('Resolve validation errors before approval.');
    }
    return this.prisma.attendanceImport.update({
      where: { id },
      data: { status: AttendanceImportStatus.APPROVED, approvedAt: new Date() },
    });
  }

  private parseDateTime(value: ExcelJS.CellValue, date: Date): Date | null {
    if (!value) return null;
    if (value instanceof Date) return value;
    const stringValue = String(value);
    const parsed = new Date(stringValue);
    if (!Number.isNaN(parsed.getTime())) return parsed;
    const match = stringValue.match(/^(\d{1,2}):(\d{2})/);
    if (!match) return null;
    const result = new Date(date);
    result.setHours(Number(match[1]), Number(match[2]), 0, 0);
    return result;
  }
}
