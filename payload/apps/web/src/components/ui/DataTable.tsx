import { ChevronLeft, ChevronRight, Inbox } from 'lucide-react';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useUiStore } from '../../stores/ui-store';
import { EmptyState } from './EmptyState';

export type DataTableColumn<T> = {
  key: string;
  header: ReactNode;
  cell: (row: T, index: number) => ReactNode;
  className?: string;
};

export function DataTable<T>({
  rows,
  columns,
  rowKey,
  isLoading = false,
  pageSize = 8,
  emptyTitle = 'لا توجد سجلات',
  emptyDescription = 'ستظهر البيانات هنا عند توفرها.',
  emptyAction,
  minWidth = 760,
  recordLabel = 'سجل',
}: {
  rows: T[];
  columns: DataTableColumn<T>[];
  rowKey: (row: T, index: number) => string;
  isLoading?: boolean;
  pageSize?: number;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  minWidth?: number;
  recordLabel?: string;
}) {
  const locale = useUiStore((state) => state.locale);
  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));

  useEffect(() => {
    setPage((current) => Math.min(current, totalPages));
  }, [totalPages]);

  const visibleRows = useMemo(
    () => rows.slice((page - 1) * pageSize, page * pageSize),
    [page, pageSize, rows],
  );

  const previousIcon = locale === 'ar' ? ChevronRight : ChevronLeft;
  const nextIcon = locale === 'ar' ? ChevronLeft : ChevronRight;
  const PreviousIcon = previousIcon;
  const NextIcon = nextIcon;

  return (
    <section className="data-table-card">
      <div className="table-shell">
        <table className="data-table" style={{ minWidth }}>
          <thead>
            <tr>
              {columns.map((column) => (
                <th key={column.key} className={`${column.className ?? ''} ${column.key === 'actions' ? 'table-actions-cell' : ''}`.trim()}>{column.header}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading
              ? Array.from({ length: 4 }, (_, rowIndex) => (
                  <tr key={`loading-${rowIndex}`} className="table-loading-row">
                    {columns.map((column) => (
                      <td key={column.key}><span className="table-skeleton" /></td>
                    ))}
                  </tr>
                ))
              : null}

            {!isLoading && visibleRows.map((row, index) => (
              <tr key={rowKey(row, index)}>
                {columns.map((column) => (
                  <td key={column.key} className={`${column.className ?? ''} ${column.key === 'actions' ? 'table-actions-cell' : ''}`.trim()}>
                    {column.cell(row, (page - 1) * pageSize + index)}
                  </td>
                ))}
              </tr>
            ))}

            {!isLoading && !rows.length ? (
              <tr>
                <td colSpan={columns.length} className="p-0">
                  <EmptyState
                    icon={Inbox}
                    title={emptyTitle}
                    description={emptyDescription}
                    action={emptyAction}
                  />
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      {!isLoading && rows.length ? (
        <footer className="table-footer">
          <div className="table-record-summary">
            <span className="table-record-dot" />
            {rows.length.toLocaleString(locale === 'ar' ? 'ar-SA-u-nu-arab' : 'en-US')} {recordLabel}
            {totalPages === 1 ? <span className="table-end-message">— لا مزيد من السجلات</span> : null}
          </div>

          {totalPages > 1 ? (
            <div className="table-pagination" aria-label="ترقيم الصفحات">
              <button
                type="button"
                className="pagination-button"
                disabled={page === 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                aria-label="الصفحة السابقة"
              >
                <PreviousIcon size={17} />
              </button>
              <span className="pagination-status">صفحة {page} من {totalPages}</span>
              <button
                type="button"
                className="pagination-button"
                disabled={page === totalPages}
                onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                aria-label="الصفحة التالية"
              >
                <NextIcon size={17} />
              </button>
            </div>
          ) : null}
        </footer>
      ) : null}
    </section>
  );
}
