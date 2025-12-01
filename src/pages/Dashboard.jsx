import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  LayoutDashboard, 
  Users, 
  BookOpen, 
  ClipboardList, 
  AlertTriangle, 
  XCircle,
  Clock,
  Calendar,
  TrendingUp,
  FileText
} from 'lucide-react';
import { toast } from 'sonner';
import { getDashboard } from '@/utils/api';
import { generateYearReportPDF } from '@/utils/dashboardPdfExport';

export default function Dashboard() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [expiringSoon, setExpiringSoon] = useState([]);
  const [expired, setExpired] = useState([]);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      const res = await getDashboard();
      setData(res.data);
      calculateExpirations(res.data.all_participations);
    } catch (error) {
      console.error('Errore nel caricamento dashboard:', error);
      toast.error('Errore nel caricamento della dashboard');
    } finally {
      setLoading(false);
    }
  };

  const calculateExpirations = (participations) => {
    const yearsMap = { '2 anni': 2, '4 anni': 4, '5 anni': 5 };
    const now = new Date();
    const threeMonthsFromNow = new Date();
    threeMonthsFromNow.setMonth(now.getMonth() + 3);

    // Raggruppa per corso e infermiere
    const latestByNurseAndCourse = new Map();
    
    participations.forEach(p => {
      const key = `${p.nurse_id}-${p.course_id}`;
      if (!latestByNurseAndCourse.has(key)) {
        latestByNurseAndCourse.set(key, p);
      } else {
        const existing = latestByNurseAndCourse.get(key);
        if (new Date(p.data_partecipazione) > new Date(existing.data_partecipazione)) {
          latestByNurseAndCourse.set(key, p);
        }
      }
    });

    const expiringSoonList = [];
    const expiredList = [];

    latestByNurseAndCourse.forEach(p => {
      if (p.scadenza === 'mai') return;
      
      const years = yearsMap[p.scadenza];
      if (!years) return;

      const partDate = new Date(p.data_partecipazione);
      const expiryDate = new Date(partDate);
      expiryDate.setFullYear(expiryDate.getFullYear() + years);

      if (expiryDate < now) {
        expiredList.push({ ...p, expiry_date: expiryDate });
      } else if (expiryDate <= threeMonthsFromNow) {
        expiringSoonList.push({ ...p, expiry_date: expiryDate });
      }
    });

    setExpiringSoon(expiringSoonList.sort((a, b) => a.expiry_date - b.expiry_date));
    setExpired(expiredList.sort((a, b) => a.expiry_date - b.expiry_date));
  };

  const handleExportYearReport = () => {
    const currentYear = new Date().getFullYear();
    generateYearReportPDF(currentYear, data.stats, data.year_participations);
    toast.success('Report generato!', {
      description: `Il report dell'anno ${currentYear} è stato scaricato`
    });
  };

  if (loading) {
    return (
      <div className="container mx-auto p-6 max-w-7xl">
        <div className="flex items-center justify-center h-64">
          <div className="text-muted-foreground">Caricamento...</div>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const currentYear = new Date().getFullYear();

  return (
    <div className="container mx-auto p-6 max-w-7xl">
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <LayoutDashboard className="h-8 w-8 text-primary" />
          <h1 className="text-3xl font-bold">Dashboard</h1>
        </div>
      </div>

      {/* Statistiche Generali */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <Card className="shadow-sm hover:shadow-md transition-shadow cursor-pointer" onClick={() => navigate('/nurses')}>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Infermieri</p>
                <p className="text-3xl font-bold text-blue-600">{data.stats.total_nurses}</p>
              </div>
              <Users className="h-12 w-12 text-blue-600 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm hover:shadow-md transition-shadow cursor-pointer" onClick={() => navigate('/courses')}>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Corsi Totali</p>
                <p className="text-3xl font-bold text-cyan-600">{data.stats.total_courses}</p>
              </div>
              <BookOpen className="h-12 w-12 text-cyan-600 opacity-20" />
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm hover:shadow-md transition-shadow cursor-pointer" onClick={() => navigate('/participations')}>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Partecipazioni Totali</p>
                <p className="text-3xl font-bold text-green-600">{data.stats.total_participations}</p>
              </div>
              <ClipboardList className="h-12 w-12 text-green-600 opacity-20" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Alert Critici */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        {/* Corsi Obbligatori Incompleti */}
        <Card 
  className={`shadow-sm cursor-pointer hover:shadow-md transition-shadow ${data.obligatory_with_missing.length > 0 ? 'border-red-300' : 'border-green-300'}`}
  onClick={() => data.obligatory_with_missing.length > 0 && navigate('/alerts?type=missing')}
>
          <CardHeader className={`${data.obligatory_with_missing.length > 0 ? 'bg-red-50' : 'bg-green-50'}`}>
            <CardTitle className="flex items-center gap-2 text-lg">
              <XCircle className={`h-5 w-5 ${data.obligatory_with_missing.length > 0 ? 'text-red-600' : 'text-green-600'}`} />
              <span className={data.obligatory_with_missing.length > 0 ? 'text-red-800' : 'text-green-800'}>
                Corsi Obbligatori
              </span>
              <Badge variant={data.obligatory_with_missing.length > 0 ? 'destructive' : 'default'} className="ml-auto">
                {data.obligatory_with_missing.length > 0 ? data.obligatory_with_missing.length : '0'}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            {data.obligatory_with_missing.length === 0 ? (
              <p className="text-sm text-green-700">Tutti gli infermieri hanno completato i corsi obbligatori</p>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {data.obligatory_with_missing.map(course => (
                  <div key={course.id} className="p-3 bg-red-50 rounded border border-red-200">
                    <div className="font-medium text-sm text-red-900">{course.titolo}</div>
                    <div className="text-xs text-red-700 mt-1">
                      {course.missing_nurses} infermier{course.missing_nurses > 1 ? 'i' : 'e'} mancant{course.missing_nurses > 1 ? 'i' : 'e'}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Certificazioni Scadute */}
        <Card 
  className={`shadow-sm cursor-pointer hover:shadow-md transition-shadow ${expired.length > 0 ? 'border-red-300' : 'border-green-300'}`}
  onClick={() => expired.length > 0 && navigate('/alerts?type=expired')}
>
          <CardHeader className={`${expired.length > 0 ? 'bg-red-50' : 'bg-green-50'}`}>
            <CardTitle className="flex items-center gap-2 text-lg">
              <AlertTriangle className={`h-5 w-5 ${expired.length > 0 ? 'text-red-600' : 'text-green-600'}`} />
              <span className={expired.length > 0 ? 'text-red-800' : 'text-green-800'}>
                Certificazioni Scadute
              </span>
              <Badge variant={expired.length > 0 ? 'destructive' : 'default'} className="ml-auto">
                {expired.length}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            {expired.length === 0 ? (
              <p className="text-sm text-green-700">Nessuna certificazione scaduta</p>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {expired.slice(0, 5).map((item, idx) => (
                  <div key={idx} className="p-3 bg-red-50 rounded border border-red-200">
                    <div className="font-medium text-sm text-red-900">{item.course_title}</div>
                    <div className="text-xs text-red-700 mt-1">
                      {item.nurse_nome} {item.nurse_cognome} - Scaduto il {item.expiry_date.toLocaleDateString('it-IT')}
                    </div>
                  </div>
                ))}
                {expired.length > 5 && (
                  <p className="text-xs text-red-600 text-center">+ altre {expired.length - 5}</p>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* In Scadenza (3 mesi) */}
        <Card 
  className={`shadow-sm cursor-pointer hover:shadow-md transition-shadow ${expiringSoon.length > 0 ? 'border-orange-300' : 'border-green-300'}`}
  onClick={() => expiringSoon.length > 0 && navigate('/alerts?type=expiring')}
>
          <CardHeader className={`${expiringSoon.length > 0 ? 'bg-orange-50' : 'bg-green-50'}`}>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Clock className={`h-5 w-5 ${expiringSoon.length > 0 ? 'text-orange-600' : 'text-green-600'}`} />
              <span className={expiringSoon.length > 0 ? 'text-orange-800' : 'text-green-800'}>
                In Scadenza (3 mesi)
              </span>
              <Badge variant={expiringSoon.length > 0 ? 'outline' : 'default'} className="ml-auto border-orange-300 text-orange-700">
                {expiringSoon.length}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            {expiringSoon.length === 0 ? (
              <p className="text-sm text-green-700">Nessuna certificazione in scadenza nei prossimi 3 mesi</p>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {expiringSoon.slice(0, 5).map((item, idx) => (
                  <div key={idx} className="p-3 bg-orange-50 rounded border border-orange-200">
                    <div className="font-medium text-sm text-orange-900">{item.course_title}</div>
                    <div className="text-xs text-orange-700 mt-1">
                      {item.nurse_nome} {item.nurse_cognome} - Scade il {item.expiry_date.toLocaleDateString('it-IT')}
                    </div>
                  </div>
                ))}
                {expiringSoon.length > 5 && (
                  <p className="text-xs text-orange-600 text-center">+ altre {expiringSoon.length - 5}</p>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Sintesi Anno Corrente */}
      <Card className="shadow-sm">
        <CardHeader className="bg-gradient-to-r from-cyan-50 to-blue-50">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-6 w-6 text-cyan-600" />
              Sintesi Anno {currentYear}
            </CardTitle>
            <Button
              onClick={handleExportYearReport}
              className="gap-2 bg-cyan-600 hover:bg-cyan-700 text-white"
            >
              <FileText className="h-4 w-4" />
              Scarica Report PDF
            </Button>
          </div>
        </CardHeader>
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="flex items-center gap-4 p-6 bg-gradient-to-r from-cyan-50 to-blue-50 rounded-lg">
              <TrendingUp className="h-12 w-12 text-cyan-600" />
              <div>
                <p className="text-sm text-muted-foreground">Corsi Unici Erogati</p>
                <p className="text-4xl font-bold text-cyan-600">{data.stats.year_unique_courses}</p>
              </div>
            </div>
            <div className="flex items-center gap-4 p-6 bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg">
              <ClipboardList className="h-12 w-12 text-green-600" />
              <div>
                <p className="text-sm text-muted-foreground">Partecipazioni Totali</p>
                <p className="text-4xl font-bold text-green-600">{data.stats.year_participations}</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
