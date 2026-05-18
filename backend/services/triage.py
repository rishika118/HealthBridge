HIGH_KEYWORDS = [
    'chest pain', 'heart attack', 'stroke', 'difficulty breathing',
    'shortness of breath', 'unconscious', 'seizure', 'severe bleeding',
    'anaphylaxis', 'allergic reaction', 'severe headache', 'paralysis',
    'vision loss', 'coughing blood', 'vomiting blood', 'high fever 104',
    'suicidal', 'overdose', 'severe abdominal pain', 'can\'t breathe'
]

MEDIUM_KEYWORDS = [
    'fever', 'vomiting', 'diarrhea', 'moderate pain', 'infection',
    'sprain', 'fracture', 'cut', 'wound', 'migraine', 'dizzy',
    'nausea', 'rash', 'swelling', 'pain', 'cough', 'cold', 'flu',
    'urinary', 'ear pain', 'sore throat', 'back pain', 'joint pain'
]

def assess_priority(symptoms):
    if not symptoms:
        return 'low'
    text = symptoms.lower()
    for keyword in HIGH_KEYWORDS:
        if keyword in text:
            return 'high'
    for keyword in MEDIUM_KEYWORDS:
        if keyword in text:
            return 'medium'
    return 'low'