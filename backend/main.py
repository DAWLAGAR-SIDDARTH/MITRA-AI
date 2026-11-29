from io import BytesIO
from typing import Literal
import re

import fitz
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

app = FastAPI(title="Mitra AI API", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

MAX_UPLOAD_BYTES = 12 * 1024 * 1024
ALLOWED_TYPES = {
    "application/pdf",
    "image/png",
    "image/jpeg",
    "image/webp",
}


class ExplainRequest(BaseModel):
    field_name: str = Field(min_length=1, max_length=120)
    language: Literal["English", "Hindi"] = "English"


class DraftRequest(BaseModel):
    answers: dict[str, str]
    language: Literal["English", "Hindi"] = "English"


FIELD_HELP = {
    "name": {
        "English": "Enter your full name exactly as it appears on your supporting identity document.",
        "Hindi": "अपना पूरा नाम उसी तरह लिखें जैसा आपके पहचान दस्तावेज़ पर है।",
    },
    "date of birth": {
        "English": "Enter your date of birth in the format requested on the form. Check the date format before continuing.",
        "Hindi": "फॉर्म में मांगे गए प्रारूप में अपनी जन्मतिथि भरें। आगे बढ़ने से पहले तारीख का प्रारूप जांचें।",
    },
    "address": {
        "English": "Enter your current address. If the form asks for a permanent address separately, fill that field too.",
        "Hindi": "अपना वर्तमान पता भरें। यदि स्थायी पते के लिए अलग जगह है, तो उसे भी भरें।",
    },
    "mobile": {
        "English": "Enter a mobile number you can access. Check every digit before continuing.",
        "Hindi": "ऐसा मोबाइल नंबर भरें जिसका उपयोग आप कर सकते हैं। आगे बढ़ने से पहले सभी अंक जांचें।",
    },
    "income": {
        "English": "Enter income only as requested by the form (for example, annual family income). Confirm the period and units.",
        "Hindi": "फॉर्म में जिस प्रकार की आय मांगी गई है वही भरें, जैसे वार्षिक पारिवारिक आय। अवधि और इकाई जांचें।",
    },
    "caste": {
        "English": "Use the category exactly as supported by your valid documents and as requested by the form.",
        "Hindi": "अपने वैध दस्तावेज़ों और फॉर्म में दिए गए विकल्पों के अनुसार ही श्रेणी चुनें।",
    },
    "account": {
        "English": "Enter bank details only if this form requires them. Verify the account number and IFSC from your bank records.",
        "Hindi": "बैंक विवरण तभी भरें जब फॉर्म में मांगे गए हों। खाता संख्या और IFSC बैंक रिकॉर्ड से जांचें।",
    },
}

def help_for(field_name: str, language: str) -> str:
    name = field_name.lower()
    for keyword, translations in FIELD_HELP.items():
        if keyword in name:
            return translations[language]
    if language == "Hindi":
        return "इस फ़ील्ड का अर्थ संबंधित योजना के आधिकारिक निर्देशों में जांचें। केवल सही और सत्यापित जानकारी भरें।"
    return "Check the form's official instructions for this field. Enter only information you know to be accurate."


@app.get("/health")
def health():
    return {"status": "ok", "service": "mitra-ai-api", "ai_configured": False}


@app.post("/api/forms/extract")
async def extract_form(file: UploadFile = File(...)):
    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(status_code=415, detail="Upload a PDF, PNG, JPEG, or WebP file.")
    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="The uploaded file is empty.")
    if len(content) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="File must be 12 MB or smaller.")

    extracted_text = ""
    if file.content_type == "application/pdf":
        try:
            document = fitz.open(stream=content, filetype="pdf")
            extracted_text = "\n".join(page.get_text() for page in document).strip()
            document.close()
        except Exception:
            raise HTTPException(status_code=400, detail="This PDF could not be read. Try another PDF.")
    else:
        extracted_text = "Image uploaded. OCR is not enabled in this prototype yet."

    # Detect likely field labels from extracted text. This is a helper, not a guarantee.
    candidates = []
    for line in extracted_text.splitlines():
        clean = re.sub(r"\s+", " ", line).strip(" :-\t")
        if 2 <= len(clean) <= 70 and (
            "____" in line or ":" in line or
            any(word in clean.lower() for word in [
                "name", "address", "date of birth", "mobile", "income",
                "account", "नाम", "पता", "जन्मतिथि", "मोबाइल"
            ])
        ):
            clean = clean.replace("____", "").strip(" :-")
            if clean and clean not in candidates:
                candidates.append(clean)
        if len(candidates) >= 20:
            break

    return {
        "filename": file.filename or "uploaded-form",
        "content_type": file.content_type,
        "text": extracted_text[:20000],
        "fields": candidates,
        "note": "Extraction can miss fields. Confirm every field against the original form.",
    }


@app.post("/api/forms/explain")
def explain_field(request: ExplainRequest):
    return {
        "field_name": request.field_name,
        "explanation": help_for(request.field_name, request.language),
        "source": "prototype guidance; check official form instructions",
    }


@app.post("/api/forms/draft")
def create_draft(request: DraftRequest):
    # Preserve only user-provided answers; never generate missing personal details.
    cleaned = {
        str(key).strip(): str(value).strip()
        for key, value in request.answers.items()
        if str(key).strip()
    }
    missing = [key for key, value in cleaned.items() if not value]
    return {
        "answers": cleaned,
        "missing_fields": missing,
        "message": (
            "Draft prepared. Review all answers against your documents before use."
            if request.language == "English"
            else "ड्राफ्ट तैयार है। उपयोग से पहले सभी उत्तर अपने दस्तावेज़ों से जांचें।"
        ),
    }
