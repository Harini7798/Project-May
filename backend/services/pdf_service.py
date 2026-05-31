from PyPDF2 import PdfReader


class PDFService:
    @staticmethod
    def extract_text(file_storage):
        reader = PdfReader(file_storage)
        text = []
        for page in reader.pages:
            text.append(page.extract_text() or "")
        return "\n".join(text).strip()
