# Drive to Cloud Storage Transfer App

אפליקציית ווב להעברת תיקיות שלמות מ-Google Drive ל-Google Cloud Storage בקלות ובמהירות.

## תכונות עיקריות

- **העברה רקורסיבית**: העברת תיקיות מקוננות עם שמירה על מבנה התיקיות המקורי
- **אימות מאובטח**: שימוש ב-Google OAuth 2.0 לגישה מאובטחת לשירותי Google
- **מעקב התקדמות**: מעקב בזמן אמת אחר התקדמות ההעברה
- **ממשק משתמש מודרני**: עיצוב רספונסיבי ונוח לשימוש
- **פריסה קלה**: מוכן לפריסה ב-Google Cloud Run

## ארכיטקטורה

- **Frontend**: React עם Tailwind CSS ו-shadcn/ui
- **Backend**: Flask (Python) עם Google APIs
- **אימות**: Google OAuth 2.0
- **פריסה**: Docker container ב-Google Cloud Run

## התחלה מהירה

### דרישות מקדימות

- Node.js 18+ ו-pnpm
- Python 3.11+
- Docker
- Google Cloud SDK (לפריסה)
- חשבון Google Cloud Platform עם פרויקט פעיל

### הגדרה מקומית

1. **שכפל את הפרויקט**:
   ```bash
   git clone <repository-url>
   cd drive-to-gcs-app
   ```

2. **הגדר משתני סביבה**:
   ```bash
   cp .env.example .env
   # ערוך את קובץ .env עם הפרטים שלך
   ```

3. **הכן את ה-Backend**:
   ```bash
   cd backend
   source venv/bin/activate
   pip install -r requirements.txt
   python src/main.py
   ```

4. **הכן את ה-Frontend** (בטרמינל נפרד):
   ```bash
   cd frontend
   pnpm install
   pnpm run dev
   ```

5. **פתח דפדפן** וגש ל-`http://localhost:5173`

### פריסה ב-Google Cloud Run

1. **הכן את הפרויקט**:
   ```bash
   # בנה את ה-React app
   cd frontend && pnpm run build && cd ..
   
   # העתק קבצים ל-Flask
   cp -r frontend/dist/* backend/src/static/
   ```

2. **השתמש בסקריפט הפריסה**:
   ```bash
   ./deploy.sh YOUR_PROJECT_ID us-central1
   ```

   או פרוס ידנית:
   ```bash
   # בנה ודחוף את התמונה
   docker build -t drive-to-gcs-app .
   docker tag drive-to-gcs-app gcr.io/YOUR_PROJECT_ID/drive-to-gcs-app
   docker push gcr.io/YOUR_PROJECT_ID/drive-to-gcs-app
   
   # פרוס ל-Cloud Run
   gcloud run deploy drive-to-gcs-app \
     --image gcr.io/YOUR_PROJECT_ID/drive-to-gcs-app \
     --platform managed \
     --region us-central1 \
     --allow-unauthenticated
   ```

## הגדרת Google Cloud

### 1. הפעלת APIs

עבור ל-[Google Cloud Console](https://console.cloud.google.com/) והפעל:
- Google Drive API
- Google Cloud Storage JSON API

### 2. יצירת OAuth Credentials

1. עבור ל-"APIs & Services" > "Credentials"
2. צור "OAuth client ID" מסוג "Web application"
3. הוסף redirect URIs:
   - `http://localhost:5000/api/auth/callback` (פיתוח)
   - `https://your-app-url.com/api/auth/callback` (פרודקשן)

### 3. יצירת Cloud Storage Bucket

1. עבור ל-[Cloud Storage Console](https://console.cloud.google.com/storage)
2. צור bucket חדש עם שם ייחודי
3. הגדר הרשאות לפי הצורך

## משתני סביבה

```bash
# Google OAuth
GOOGLE_CLIENT_ID=your_client_id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your_client_secret
REDIRECT_URI=http://localhost:5000/api/auth/callback

# Flask
SECRET_KEY=your_random_secret_key
FLASK_ENV=development

# Server
PORT=5000
```

## API Endpoints

- `POST /api/auth/google` - התחלת תהליך OAuth
- `GET /api/auth/callback` - טיפול בחזרה מ-OAuth
- `GET /api/auth/status` - בדיקת סטטוס אימות
- `POST /api/auth/logout` - התנתקות
- `POST /api/transfer` - התחלת העברת קבצים
- `GET /api/transfer/status` - בדיקת סטטוס העברה

## מבנה הפרויקט

```
drive-to-gcs-app/
├── frontend/                 # React application
│   ├── src/
│   │   ├── components/      # React components
│   │   └── ...
├── backend/                 # Flask application
│   ├── src/
│   │   ├── routes/         # API routes
│   │   ├── models/         # Database models
│   │   └── main.py         # Application entry point
├── Dockerfile              # Container configuration
├── deploy.sh              # Deployment script
├── SETUP_GUIDE.md         # Detailed setup guide
└── README.md              # This file
```

## פתרון בעיות

### שגיאות OAuth
- ודא שה-redirect URI תואם בדיוק
- בדוק שה-APIs מופעלים בפרויקט

### שגיאות העברה
- ודא שיש הרשאות לגישה ל-bucket
- בדוק שהמזהה של התיקייה נכון

### בעיות פריסה
- ודא שה-Docker daemon פועל
- בדוק שיש הרשאות ל-Container Registry

## תרומה

1. צור fork של הפרויקט
2. צור branch חדש (`git checkout -b feature/amazing-feature`)
3. בצע commit לשינויים (`git commit -m 'Add amazing feature'`)
4. דחוף ל-branch (`git push origin feature/amazing-feature`)
5. פתח Pull Request

## רישיון

פרויקט זה מופץ תחת רישיון MIT. ראה קובץ `LICENSE` לפרטים נוספים.

## תמיכה

לתמיכה טכנית או שאלות, פנה דרך:
- Issues ב-GitHub
- דוא"ל: support@example.com

---

**הערה**: פרויקט זה נוצר עבור העברת קבצים בין שירותי Google. השתמש באחריות ובהתאם למדיניות השימוש של Google.
