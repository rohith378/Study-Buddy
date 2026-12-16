export async function extractTextFromPDF(file) {
  if (file.size > 20 * 1024 * 1024) throw Error('PDF exceeds 20 MB.')
  const [pdfjs, worker] = await Promise.all([
    import('pdfjs-dist/legacy/build/pdf.mjs'),
    import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'),
  ])
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default
  const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false }).promise
  try {
    const pages = []
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i)
      const content = await page.getTextContent()
      pages.push(content.items.map((x) => (x.str || '') + (x.hasEOL ? '\n' : ' ')).join(''))
      page.cleanup()
    }
    return pages.join('\n').trim()
  } finally {
    await pdf.destroy()
  }
}
