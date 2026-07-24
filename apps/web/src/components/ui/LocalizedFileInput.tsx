import { FileSpreadsheet, Upload, X } from 'lucide-react';
import { useId, useRef } from 'react';
import { ActionButton } from './ActionButton';

export function LocalizedFileInput({
  label,
  file,
  onChange,
  accept = '.csv,.xlsx',
  required = false,
  hint,
}: {
  label: string;
  file?: File;
  onChange: (file?: File) => void;
  accept?: string;
  required?: boolean;
  hint?: string;
}) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="field-block">
      <span className="field-label">{label}{required ? ' *' : ''}</span>
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept={accept}
        className="sr-only"
        onChange={(event) => onChange(event.target.files?.[0])}
      />
      <div className={`localized-file-input ${file ? 'has-file' : ''}`}>
        <div className="localized-file-icon"><FileSpreadsheet size={22} /></div>
        <div className="min-w-0 flex-1">
          <p className="localized-file-name">{file?.name ?? 'لم يتم اختيار ملف'}</p>
          <p className="localized-file-hint">{hint ?? 'CSV أو XLSX — بحد أقصى 10MB'}</p>
        </div>
        <button type="button" className="btn-secondary localized-file-button" onClick={() => inputRef.current?.click()}>
          <Upload size={17} /> اختيار ملف
        </button>
        {file ? (
          <ActionButton
            label="إزالة الملف"
            tone="danger"
            onAction={() => {
              if (inputRef.current) inputRef.current.value = '';
              onChange(undefined);
            }}
          >
            <X size={17} />
          </ActionButton>
        ) : null}
      </div>
    </div>
  );
}
