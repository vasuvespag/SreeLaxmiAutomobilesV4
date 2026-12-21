declare module 'pdf-parse' {
  interface PDFParseResult { text: string; numpages: number; info?: unknown; }
  function pdfParse(data: Buffer | Uint8Array): Promise<PDFParseResult>;
  export = pdfParse;
}
