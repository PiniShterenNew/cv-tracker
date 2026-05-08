import pdfParse from "pdf-parse";

export interface PdfText {
  text: string;    // full document, pages separated by "\n\n---\n\n"
  pages: string[]; // one entry per page
}

const BROKEN_CHAR_RE = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g;

function clean(s: string): string {
  return s.replace(BROKEN_CHAR_RE, "");
}

export async function extractPdfText(
  input: File | ArrayBuffer
): Promise<PdfText> {
  const buf =
    input instanceof ArrayBuffer ? Buffer.from(input) : Buffer.from(await input.arrayBuffer());

  const pages: string[] = [];

  await pdfParse(buf, {
    pagerender(pageData) {
      return pageData.getTextContent({ normalizeWhitespace: false }).then(
        (content: { items: Array<{ str: string; hasEOL?: boolean }> }) => {
          let pageText = "";
          for (const item of content.items) {
            if (item.hasEOL) {
              pageText += clean(item.str) + "\n";
            } else {
              pageText += item.str;
            }
          }
          pages.push(pageText.trim());
          return pageText;
        }
      );
    },
  });

  return {
    pages,
    text: pages.join("\n\n---\n\n"),
  };
}
