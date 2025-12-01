import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, AlertTriangle, XCircle, Clock, User } from 'lucide-react';
import { toast } from 'sonner';
import { getDashboard, getMissingNursesForCourse } from '@/utils/api';

export default function Alerts() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const type = searchParams.get('type'); // 'missing', 'expired', 'expiring'
  
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filteredData, setFilteredData] = useState([]);
  const [missingNurses, setMissingNurses] = useState({});

  useEffect(() => {
    loadData();
  }, [type]);

  const loadData = async () => {
    try {
      const res = await getDashboard();
      setData(res.data);
      await processData(res.data);
    } catch (error) {
      console.error('Errore nel caricamento:', error);
      toast.error('Errore nel caricamento dei dati');
    } finally {
      setLoading(false);
    }
  };

  const processData = async (dashboardData) => {
    if (type === 'missing') {
      setFilteredData(dashboardData.obligatory_with_missing);
      
      // Carica gli infermieri mancanti per ogni corso
      const nursesMap = {};
      for (const course of dashboardData.obligatory_with_missing) {
        try {
          const res = await getMissingNursesForCourse(course.id);
          nursesMap[course.id] = res.data;
        } catch (error) {
          console.error(`Errore nel caricamento infermieri mancanti per corso ${course.id}:`, error);
          nursesMap[course.id] = [];
        }
      }
      setMissingNurses(nursesMap);
    } else if (type === 'expired' || type === 'expiring') {
      calculateExpirations(dashboardData.all_participations);
    }
  };

  const calculateExpirations = (participations) => {
    const yearsMap = { '2 anni': 2, '4 anni': 4, '5 anni': 5 };
    const now = new Date();
    const threeMonthsFromNow = new Date();
    threeMonthsFromNow.setMonth(now.getMonth() + 3);

    // Raggruppa per corso e infermiere (prendi solo l'ultima partecipazione)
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

    if (type === 'expired') {
      // Raggruppa per corso
      const groupedByCourse = expiredList.reduce((acc, item) => {
        if (!acc[item.course_id]) {
          acc[item.course_id] = {
            course_id: item.course_id,
            course_title: item.course_title,
            nurses: []
          };
        }
        acc[item.course_id].nurses.push({
          nurse_id: item.nurse_id,
          nurse_nome: item.nurse_nome,
          nurse_cognome: item.nurse_cognome,
          expiry_date: item.expiry_date,
          data_partecipazione: item.data_partecipazione
        });
        return acc;
      }, {});
      
      setFilteredData(Object.values(groupedByCourse));
    } else if (type === 'expiring') {
      // Raggruppa per corso
      const groupedByCourse = expiringSoonList.reduce((acc, item) => {
        if (!acc[item.course_id]) {
          acc[item.course_id] = {
            course_id: item.course_id,
            course_title: item.course_title,
            nurses: []
          };
        }
        acc[item.course_id].nurses.push({
          nurse_id: item.nurse_id,
          nurse_nome: item.nurse_nome,
          nurse_cognome: item.nurse_cognome,
          expiry_date: item.expiry_date,
          data_partecipazione: item.data_partecipazione
        });
        return acc;
      }, {});
      
      setFilteredData(Object.values(groupedByCourse));
    }
  };

  const getTitle = () => {
    switch (type) {
      case 'missing':
        return 'Corsi Obbligatori Non Completati';
      case 'expired':
        return 'Certificazioni Scadute';
      case 'expiring':
        return 'Certificazioni in Scadenza (3 mesi)';
      default:
        return 'Alert';
    }
  };

  const getIcon = () => {
    switch (type) {
      case 'missing':
        return <XCircle className="h-6 w-6" />;
      case 'expired':
        return <AlertTriangle className="h-6 w-6" />;
      case 'expiring':
        return <Clock className="h-6 w-6" />;
      default:
        return null;
    }
  };

  const getColorClasses = () => {
    switch (type) {
      case 'missing':
        return {
          border: 'border-red-300',
          bg: 'bg-red-50',
          text: 'text-red-800',
          badgeBorder: 'border-red-300',
          badgeText: 'text-red-700',
          cardBg: 'bg-red-50',
          cardBorder: 'border-red-200',
          cardHover: 'hover:bg-red-100',
          icon: 'text-red-600',
          badge: 'bg-red-100 text-red-800'
        };
      case 'expired':
        return {
          border: 'border-red-300',
          bg: 'bg-red-50',
          text: 'text-red-800',
          badgeBorder: 'border-red-300',
          badgeText: 'text-red-700',
          cardBg: 'bg-red-50',
          cardBorder: 'border-red-200',
          cardHover: 'hover:bg-red-100',
          icon: 'text-red-600',
          badge: 'bg-red-100 text-red-800'
        };
      case 'expiring':
        return {
          border: 'border-orange-300',
          bg: 'bg-orange-50',
          text: 'text-orange-800',
          badgeBorder: 'border-orange-300',
          badgeText: 'text-orange-700',
          cardBg: 'bg-orange-50',
          cardBorder: 'border-orange-200',
          cardHover: 'hover:bg-orange-100',
          icon: 'text-orange-600',
          badge: 'bg-orange-100 text-orange-800'
        };
      default:
        return {
          border: 'border-gray-300',
          bg: 'bg-gray-50',
          text: 'text-gray-800',
          badgeBorder: 'border-gray-300',
          badgeText: 'text-gray-700',
          cardBg: 'bg-gray-50',
          cardBorder: 'border-gray-200',
          cardHover: 'hover:bg-gray-100',
          icon: 'text-gray-600',
          badge: 'bg-gray-100 text-gray-800'
        };
    }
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

  const colorClasses = getColorClasses();

  return (
    <div className="container mx-auto p-6 max-w-7xl">
      <Button 
        onClick={() => navigate('/')} 
        variant="ghost" 
        className="mb-6"
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        Torna alla Dashboard
      </Button>

      <Card className={`mb-6 shadow-sm ${colorClasses.border}`}>
        <CardHeader className={colorClasses.bg}>
          <CardTitle className={`flex items-center gap-3 ${colorClasses.text}`}>
            {getIcon()}
            <span>{getTitle()}</span>
            <Badge variant="outline" className={`ml-auto ${colorClasses.badgeBorder} ${colorClasses.badgeText}`}>
              {filteredData.length} corso/i
            </Badge>
          </CardTitle>
        </CardHeader>
      </Card>

      <div className="space-y-4">
        {filteredData.length === 0 ? (
          <Card>
            <CardContent className="pt-6">
              <p className="text-center text-muted-foreground">Nessun dato disponibile</p>
            </CardContent>
          </Card>
        ) : (
          filteredData.map((course, idx) => (
            <Card key={idx} className="shadow-sm">
              <CardHeader className={colorClasses.bg}>
                <CardTitle className="text-lg flex items-center justify-between">
                  <span className={colorClasses.text}>
                    {type === 'missing' ? course.titolo : course.course_title}
                  </span>
                  <Badge className={colorClasses.badge}>
                    {type === 'missing' 
                      ? `${course.missing_nurses} mancanti` 
                      : `${course.nurses.length} infermier${course.nurses.length > 1 ? 'i' : 'e'}`
                    }
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-6">
                {type === 'missing' ? (
                  <div>
                    <div className="text-sm text-muted-foreground mb-4">
                      <p className="mb-2">
                        <strong>Totale infermieri:</strong> {course.total_nurses}
                      </p>
                      <p className="mb-2">
                        <strong>Hanno completato:</strong> {course.completed_nurses}
                      </p>
                      <p>
                        <strong>Mancanti:</strong> {course.missing_nurses}
                      </p>
                    </div>
                    
                    {/* Lista infermieri mancanti */}
                    {missingNurses[course.id] && missingNurses[course.id].length > 0 && (
                      <div className="mt-4">
                        <div className="text-sm font-semibold text-red-900 mb-3 pb-2 border-b border-red-200">
                          Infermieri che devono completare il corso:
                        </div>
                        <div className="space-y-2">
                          {missingNurses[course.id].map((nurse) => (
                            <div 
                              key={nurse.id}
                              className={`flex items-center gap-3 p-3 ${colorClasses.cardBg} rounded border ${colorClasses.cardBorder} ${colorClasses.cardHover} transition-colors cursor-pointer`}
                              onClick={() => navigate(`/nurses/${nurse.id}`)}
                            >
                              <User className={`h-5 w-5 ${colorClasses.icon}`} />
                              <div className={`font-medium ${colorClasses.text}`}>
                                {nurse.nome} {nurse.cognome}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {course.nurses.map((nurse, nurseIdx) => (
                      <div 
                        key={nurseIdx}
                        className={`flex items-center justify-between p-3 ${colorClasses.cardBg} rounded border ${colorClasses.cardBorder} ${colorClasses.cardHover} transition-colors cursor-pointer`}
                        onClick={() => navigate(`/nurses/${nurse.nurse_id}`)}
                      >
                        <div className="flex items-center gap-3">
                          <User className={`h-5 w-5 ${colorClasses.icon}`} />
                          <div>
                            <div className={`font-medium ${colorClasses.text}`}>
                              {nurse.nurse_nome} {nurse.nurse_cognome}
                            </div>
                            <div className={`text-xs ${colorClasses.badgeText} mt-1`}>
                              Completato il: {new Date(nurse.data_partecipazione).toLocaleDateString('it-IT')}
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className={`text-sm font-semibold ${colorClasses.text}`}>
                            {type === 'expired' ? 'Scaduto' : 'Scade'} il
                          </div>
                          <div className={`text-sm ${colorClasses.badgeText}`}>
                            {nurse.expiry_date.toLocaleDateString('it-IT')}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
