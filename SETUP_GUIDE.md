# מדריך הגדרה - אפליקציית העברת קבצים מ-Google Drive ל-Cloud Storage

## דרישות מקדימות

1. **חשבון Google Cloud Platform** עם פרויקט פעיל
2. **Google Cloud Storage Bucket** שנוצר מראש
3. **Google Drive API** מופעל בפרויקט
4. **Google Cloud Storage API** מופעל בפרויקט

## שלב 1: הגדרת Google Cloud Console

### 1.1 הפעלת APIs הנדרשים

1. עבור ל-[Google Cloud Console](https://console.cloud.google.com/)
2. בחר את הפרויקט שלך
3. עבור ל-"APIs & Services" > "Library"
4. חפש והפעל את ה-APIs הבאים:
   - **Google Drive API**
   - **Google Cloud Storage JSON API**

### 1.2 יצירת OAuth 2.0 Credentials

1. עבור ל-"APIs & Services" > "Credentials"
2. לחץ על "Create Credentials" > "OAuth client ID"
3. בחר "Web application"
4. הוסף את ה-URIs הבאים ב-"Authorized redirect URIs":
   - `http://localhost:5000/api/auth/callback` (לפיתוח)
   - `https://your-app-domain.com/api/auth/callback` (לפרודקשן)
5. שמור את ה-Client ID וה-Client Secret

### 1.3 יצירת Service Account (אופציונלי)

1. עבור ל-"APIs & Services" > "Credentials"
2. לחץ על "Create Credentials" > "Service account"
3. מלא את הפרטים ולחץ "Create"
4. הוסף תפקיד "Storage Admin" ו-"Drive API User"
5. צור מפתח JSON והורד אותו

## שלב 2: יצירת Google Cloud Storage Bucket

1. עבור ל-[Google Cloud Storage](https://console.cloud.google.com/storage)
2. לחץ על "Create Bucket"
3. בחר שם ייחודי ל-bucket
4. בחר מיקום ואפשרויות אחרות לפי הצורך
5. לחץ "Create"

## שלב 3: הגדרת משתני הסביבה

צור קובץ `.env` בתיקיית הפרויקט הראשית:

```bash
# Google OAuth Configuration
GOOGLE_CLIENT_ID=your_client_id_here.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your_client_secret_here
REDIRECT_URI=http://localhost:5000/api/auth/callback

# Flask Configuration
SECRET_KEY=your_random_secret_key_here
FLASK_ENV=development

# Google Cloud Configuration (אופציונלי)
GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account-key.json

# Server Configuration
PORT=5000
```

## שלב 4: הרצת האפליקציה במקומי

### 4.1 הכנת Backend

```bash
cd backend
source venv/bin/activate
pip install -r requirements.txt
python src/main.py
```

### 4.2 הכנת Frontend (בטרמינל נפרד)

```bash
cd frontend
pnpm install
pnpm run dev
```

### 4.3 גישה לאפליקציה

פתח דפדפן וגש ל-`http://localhost:5173`

## שלב 5: פריסה ב-Google Cloud Run

### 5.1 בניית הקונטיינר

```bash
# מתיקיית הפרויקט הראשית
docker build -t drive-to-gcs-app .
```

### 5.2 העלאה ל-Container Registry

```bash
# תייג את התמונה
docker tag drive-to-gcs-app gcr.io/YOUR_PROJECT_ID/drive-to-gcs-app

# העלה ל-registry
docker push gcr.io/YOUR_PROJECT_ID/drive-to-gcs-app
```

### 5.3 פריסה ב-Cloud Run

```bash
gcloud run deploy drive-to-gcs-app \
  --image gcr.io/YOUR_PROJECT_ID/drive-to-gcs-app \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars "GOOGLE_CLIENT_ID=your_client_id,GOOGLE_CLIENT_SECRET=your_client_secret,SECRET_KEY=your_secret_key"
```

או דרך ה-Console:

1. עבור ל-[Cloud Run Console](https://console.cloud.google.com/run)
2. לחץ "Create Service"
3. בחר את התמונה שהעלית
4. הגדר משתני סביבה
5. לחץ "Create"

## שלב 6: עדכון Redirect URI

לאחר הפריסה, עדכן את ה-OAuth credentials:

1. עבור ל-Google Cloud Console > APIs & Services > Credentials
2. ערוך את ה-OAuth client ID
3. הוסף את ה-URL החדש ל-"Authorized redirect URIs":
   - `https://your-cloud-run-url.com/api/auth/callback`

## פתרון בעיות נפוצות

### שגיאת "redirect_uri_mismatch"
- ודא שה-redirect URI ב-Google Console תואם בדיוק לזה שבקוד
- בדוק שאין רווחים או תווים נוספים

### שגיאת "insufficient permissions"
- ודא שה-Service Account או המשתמש המאומת יש לו הרשאות מתאימות
- בדוק שה-APIs מופעלים בפרויקט

### שגיאת "bucket not found"
- ודא שה-bucket קיים ונמצא באותו פרויקט
- בדוק שהשם נכתב נכון (case-sensitive)

### בעיות CORS
- ודא שה-CORS מוגדר נכון בשרת Flask
- בדוק שה-credentials נשלחים עם הבקשות

## אבטחה

### לפרודקשן:
1. השתמש ב-HTTPS בלבד
2. הגדר `SECRET_KEY` חזק ואקראי
3. הגבל את ה-redirect URIs לדומיינים המאושרים
4. השתמש ב-Service Account עם הרשאות מינימליות
5. הפעל logging ומעקב אחר פעילות

### משתני סביבה:
- אל תשמור credentials בקוד
- השתמש ב-Google Secret Manager לפרודקשן
- הגדר הרשאות מינימליות לכל service
