import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Progress } from '@/components/ui/progress'
import { CheckCircle, AlertCircle, Upload, FolderOpen, Cloud, Loader2 } from 'lucide-react'

const TransferForm = () => {
  const [formData, setFormData] = useState({
    driveId: '',
    bucketName: '',
    projectId: ''
  })
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [isCheckingAuth, setIsCheckingAuth] = useState(true)
  const [isTransferring, setIsTransferring] = useState(false)
  const [transferProgress, setTransferProgress] = useState(0)
  const [transferStatus, setTransferStatus] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  // Check authentication status on component mount
  useEffect(() => {
    checkAuthStatus()
    
    // Check for auth callback parameters
    const urlParams = new URLSearchParams(window.location.search)
    if (urlParams.get('auth') === 'success') {
      setIsAuthenticated(true)
      // Clean up URL
      window.history.replaceState({}, document.title, window.location.pathname)
    } else if (urlParams.get('auth') === 'error') {
      setError('שגיאה באימות: ' + (urlParams.get('message') || 'Unknown error'))
      window.history.replaceState({}, document.title, window.location.pathname)
    }
  }, [])

  const checkAuthStatus = async () => {
    try {
      const response = await fetch('/api/auth/status', {
        credentials: 'include'
      })
      if (response.ok) {
        const data = await response.json()
        setIsAuthenticated(data.authenticated)
      }
    } catch (err) {
      console.error('Error checking auth status:', err)
    } finally {
      setIsCheckingAuth(false)
    }
  }

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const handleGoogleAuth = async () => {
    try {
      setError('')
      const response = await fetch('/api/auth/google', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include'
      })
      
      if (response.ok) {
        const data = await response.json()
        // Redirect to Google OAuth
        window.location.href = data.auth_url
      } else {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to initiate authentication')
      }
    } catch (err) {
      setError('שגיאה באימות עם Google: ' + err.message)
    }
  }

  const handleTransfer = async () => {
    try {
      setError('')
      setSuccess(false)
      setIsTransferring(true)
      setTransferProgress(0)
      setTransferStatus('מתחיל העברה...')

      const response = await fetch('/api/transfer', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify(formData)
      })

      if (response.ok) {
        // Start polling for progress
        pollTransferProgress()
      } else {
        const errorData = await response.json()
        throw new Error(errorData.error || 'שגיאה בהעברה')
      }
    } catch (err) {
      setError('שגיאה בהעברה: ' + err.message)
      setIsTransferring(false)
    }
  }

  const pollTransferProgress = async () => {
    try {
      const response = await fetch('/api/transfer/status', {
        credentials: 'include'
      })
      if (response.ok) {
        const data = await response.json()
        setTransferProgress(data.progress)
        setTransferStatus(data.status)
        
        if (data.completed) {
          setIsTransferring(false)
          setSuccess(true)
          setTransferStatus('ההעברה הושלמה בהצלחה!')
        } else if (data.error) {
          setIsTransferring(false)
          setError(data.error)
        } else {
          // Continue polling
          setTimeout(pollTransferProgress, 2000)
        }
      }
    } catch (err) {
      setError('שגיאה בקבלת סטטוס ההעברה')
      setIsTransferring(false)
    }
  }

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include'
      })
      setIsAuthenticated(false)
      setFormData({ driveId: '', bucketName: '', projectId: '' })
      setSuccess(false)
      setError('')
    } catch (err) {
      console.error('Logout error:', err)
    }
  }

  if (isCheckingAuth) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p className="text-gray-600">בודק סטטוס אימות...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center mb-4">
            <FolderOpen className="h-8 w-8 text-blue-600 mr-2" />
            <Cloud className="h-8 w-8 text-green-600" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            העברת תיקיות מ-Google Drive ל-Cloud Storage
          </h1>
          <p className="text-gray-600">
            העבר תיקיות שלמות מ-Google Drive ל-Google Cloud Storage בקלות ובמהירות
          </p>
        </div>

        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center">
                <Upload className="h-5 w-5 mr-2" />
                הגדרות העברה
              </div>
              {isAuthenticated && (
                <Button variant="outline" size="sm" onClick={handleLogout}>
                  התנתק
                </Button>
              )}
            </CardTitle>
            <CardDescription>
              הזן את הפרטים הנדרשים להעברת התיקייה
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {!isAuthenticated && (
              <div className="text-center p-6 bg-blue-50 rounded-lg">
                <p className="mb-4 text-gray-700">
                  תחילה יש להתחבר עם חשבון Google שלך
                </p>
                <Button onClick={handleGoogleAuth} className="w-full">
                  התחבר עם Google
                </Button>
              </div>
            )}

            {isAuthenticated && (
              <>
                <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                  <div className="flex items-center">
                    <CheckCircle className="h-5 w-5 text-green-600 mr-2" />
                    <span className="text-green-800">מחובר בהצלחה לחשבון Google</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="driveId">מזהה תיקייה ב-Google Drive</Label>
                  <Input
                    id="driveId"
                    name="driveId"
                    value={formData.driveId}
                    onChange={handleInputChange}
                    placeholder="1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms"
                    className="text-left"
                    disabled={isTransferring}
                  />
                  <p className="text-sm text-gray-500">
                    ניתן למצוא את המזהה ב-URL של התיקייה ב-Google Drive
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="bucketName">שם Bucket ב-Google Cloud Storage</Label>
                  <Input
                    id="bucketName"
                    name="bucketName"
                    value={formData.bucketName}
                    onChange={handleInputChange}
                    placeholder="my-storage-bucket"
                    className="text-left"
                    disabled={isTransferring}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="projectId">מזהה פרויקט Google Cloud</Label>
                  <Input
                    id="projectId"
                    name="projectId"
                    value={formData.projectId}
                    onChange={handleInputChange}
                    placeholder="my-gcp-project-id"
                    className="text-left"
                    disabled={isTransferring}
                  />
                </div>

                <Button 
                  onClick={handleTransfer}
                  disabled={!formData.driveId || !formData.bucketName || !formData.projectId || isTransferring}
                  className="w-full"
                >
                  {isTransferring ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      מעביר...
                    </>
                  ) : (
                    'התחל העברה'
                  )}
                </Button>
              </>
            )}
          </CardContent>
        </Card>

        {isTransferring && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>התקדמות ההעברה</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <Progress value={transferProgress} className="w-full" />
                <p className="text-sm text-gray-600">{transferStatus}</p>
                <p className="text-sm font-medium">{transferProgress}% הושלם</p>
              </div>
            </CardContent>
          </Card>
        )}

        {error && (
          <Alert className="mb-6 border-red-200 bg-red-50">
            <AlertCircle className="h-4 w-4 text-red-600" />
            <AlertDescription className="text-red-800">
              {error}
            </AlertDescription>
          </Alert>
        )}

        {success && (
          <Alert className="mb-6 border-green-200 bg-green-50">
            <CheckCircle className="h-4 w-4 text-green-600" />
            <AlertDescription className="text-green-800">
              ההעברה הושלמה בהצלחה! כל הקבצים הועברו ל-Cloud Storage.
            </AlertDescription>
          </Alert>
        )}

        <Card className="bg-blue-50 border-blue-200">
          <CardContent className="pt-6">
            <h3 className="font-semibold mb-2">הוראות שימוש:</h3>
            <ol className="text-sm text-gray-700 space-y-1 list-decimal list-inside">
              <li>התחבר עם חשבון Google שלך</li>
              <li>העתק את מזהה התיקייה מ-URL של Google Drive</li>
              <li>הזן את שם ה-Bucket ומזהה הפרויקט ב-Google Cloud</li>
              <li>לחץ על "התחל העברה" ועקב אחר ההתקדמות</li>
            </ol>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export default TransferForm
