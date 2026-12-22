declare module "pdf-parse/lib/pdf-parse.js" {
  interface PdfData {
    numpages: number;
    numrender: number;
    info: { Title?: string; Author?: string; [key: string]: unknown };
    text: string;
  }
  const pdfParse: (dataBuffer: Buffer) => Promise<PdfData>;
  export default pdfParse;
}
