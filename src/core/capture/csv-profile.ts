export type CaptureDateFormat =
  | 'auto'
  | 'YYYY-MM-DD'
  | 'DD/MM/YYYY'
  | 'MM/DD/YYYY'
  | 'DD-MM-YYYY';

export type CaptureDecimalSeparator = ',' | '.' | 'auto';

export interface CsvColumnProfile {
  delimiter: string;
  dateColumn: string;
  descriptionColumn: string;
  amountColumn: string;
  typeColumn?: string;
  referenceColumn?: string;
  dateFormat: CaptureDateFormat;
  decimalSeparator: CaptureDecimalSeparator;
}

export const DEFAULT_CSV_PROFILE: CsvColumnProfile = {
  delimiter: ';',
  dateColumn: 'fecha',
  descriptionColumn: 'descripcion',
  amountColumn: 'monto',
  typeColumn: 'tipo',
  referenceColumn: 'referencia',
  dateFormat: 'DD/MM/YYYY',
  decimalSeparator: 'auto',
};

export type ImportMovementsErrorCode = 'missingColumns' | 'emptyFile';

export class ImportMovementsError extends Error {
  readonly code: ImportMovementsErrorCode;

  constructor(code: ImportMovementsErrorCode) {
    super(code);
    this.name = 'ImportMovementsError';
    this.code = code;
  }
}
