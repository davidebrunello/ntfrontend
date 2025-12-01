import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, User, GraduationCap, AlertTriangle, CheckCircle2, XCircle, FileText, Edit } from 'lucide-react';
import { toast } from 'sonner';
import { getNurseById, getCourses, updateNurse } from '@/utils/api';
import { generateNursePDF } from '@/utils/pdfExport';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';


export default function NurseDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [nurse, setNurse] = useState(null);
  const [allCourses, setAllCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editDialog, setEditDialog] = useState(false);
  const [editForm, setEditForm] = useState({ nome: '', cognome: '', data_servizio: '' });

  useEffect(() => {
    loadData();
  }, [id]);

  const loadData = async () => {
    try {
      const [nurseRes, coursesRes] = await Promise.all([
        getNurseById(id),
        getCourses()
      ]);
      setNurse(nurseRes.data);
      setAllCourses(coursesRes.data);
    } catch (error) {
      console.error('Errore nel caricamento:', error);
      toast.error('Errore nel caricamento dei dati');
      navigate('/nurses');
    } finally {
      setLoading(false);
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

  if (!nurse) return null;

// STEP 1: Definisci le funzioni helper che non dipendono da altre variabili
const isExpiredHelper = (latestPartDate, courseScadenza) => {
  if (courseScadenza === 'mai') return false;
  
  const yearsMap = { '2 anni': 2, '4 anni': 4, '5 anni': 5 };
  const years = yearsMap[courseScadenza];
  
  if (!years) return false;
  
  const partDate = new Date(latestPartDate);
  const expiryDate = new Date(partDate);
  expiryDate.setFullYear(expiryDate.getFullYear() + years);
  
  return new Date() > expiryDate;
};

const getExpiryDateHelper = (latestPartDate, courseScadenza) => {
  if (courseScadenza === 'mai') return null;
  
  const yearsMap = { '2 anni': 2, '4 anni': 4, '5 anni': 5 };
  const years = yearsMap[courseScadenza];
  
  if (!years) return null;
  
  const partDate = new Date(latestPartDate);
  const expiryDate = new Date(partDate);
  expiryDate.setFullYear(expiryDate.getFullYear() + years);
  
  return expiryDate;
};

// STEP 2: Definisci participations
const participations = nurse.courses || [];

// STEP 3: Raggruppa partecipazioni per corso
const courseParticipationsMap = new Map();

participations.forEach(p => {
  const courseId = p.id;
  if (!courseParticipationsMap.has(courseId)) {
    courseParticipationsMap.set(courseId, []);
  }
  courseParticipationsMap.get(courseId).push(p);
});

// STEP 4: Per ogni corso, considera solo l'ultima partecipazione
const latestParticipations = Array.from(courseParticipationsMap.values()).map(coursePartList => {
  return coursePartList.sort((a, b) => 
    new Date(b.data_partecipazione) - new Date(a.data_partecipazione)
  )[0];
});

// STEP 5: Definisci le funzioni che dipendono da latestParticipations
const getLatestParticipationForCourse = (courseId) => {
  const courseParticipations = courseParticipationsMap.get(courseId);
  if (!courseParticipations || courseParticipations.length === 0) return null;
  
  return courseParticipations.sort((a, b) => 
    new Date(b.data_partecipazione) - new Date(a.data_partecipazione)
  )[0];
};

const isExpired = (participation, course) => {
  if (!course || course.scadenza === 'mai') return false;
  
  const latestParticipation = getLatestParticipationForCourse(course.id);
  if (!latestParticipation) return false;
  
  return isExpiredHelper(latestParticipation.data_partecipazione, course.scadenza);
};

const getExpiryDate = (participation, course) => {
  if (!course || course.scadenza === 'mai') return null;
  
  const latestParticipation = getLatestParticipationForCourse(course.id);
  if (!latestParticipation) return null;
  
  return getExpiryDateHelper(latestParticipation.data_partecipazione, course.scadenza);
};

// STEP 6: Calcola i set di corsi
const completedCourseIds = new Set(latestParticipations.map(p => p.id));

const obligatoryCourses = allCourses.filter(c => c.obbligatorieta === 'obbligatorio');
const missingObligatoryCourses = obligatoryCourses.filter(c => !completedCourseIds.has(c.id));

// STEP 7: Calcola scadenze basandosi sull'ultima partecipazione
const validParticipations = latestParticipations.filter(p => {
  const course = allCourses.find(c => c.id === p.id);
  return course && !isExpired(p, course);
});

const expiredParticipations = latestParticipations.filter(p => {
  const course = allCourses.find(c => c.id === p.id);
  return course && isExpired(p, course);
});

const handleEditClick = () => {
  setEditForm({ 
    nome: nurse.nome, 
    cognome: nurse.cognome, 
    data_servizio: nurse.data_servizio 
  });
  setEditDialog(true);
};

const handleEditConfirm = async () => {
  try {
    await updateNurse(id, editForm);
    loadData(); // Ricarica i dati
    toast.success('Infermiere aggiornato con successo!');
    setEditDialog(false);
  } catch (error) {
    console.error('Errore nella modifica:', error);
    toast.error('Errore nella modifica dell\'infermiere');
  }
};


const hasIssues = missingObligatoryCourses.length > 0 || expiredParticipations.length > 0;

  return (
    <div className="container mx-auto p-6 max-w-7xl">
      <div className="flex items-center justify-between gap-4 mb-6">
        <Button 
          onClick={() => navigate('/nurses')} 
          variant="ghost"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Torna alla lista
        </Button>

        <Button
            onClick={handleEditClick}
            className="gap-2 bg-cyan-600 hover:bg-cyan-700 text-white"
        >
            <Edit className="h-4 w-4" />
            Modifica Dati
        </Button>
        
        <Button
            onClick={() => {        
                try {
                generateNursePDF(
                    nurse, 
                    allCourses, 
                    participations,
                    missingObligatoryCourses
                );
                } catch (error) {
                console.error('Errore generazione PDF:', error);
                toast.error('Errore nella generazione del PDF', {
                    description: error.message
                });
                }
            }}
            className="gap-2 bg-cyan-600 hover:bg-cyan-700 text-white"
            >
          <FileText className="h-4 w-4" />
          Scarica Report PDF
        </Button>
      </div>

      <Card className={`mb-6 shadow-sm ${hasIssues ? 'border-orange-300' : 'border-green-300'}`}>
        <CardHeader className={`${hasIssues ? 'bg-gradient-to-r from-orange-50 to-red-50' : 'bg-gradient-to-r from-green-50 to-emerald-50'}`}>
            <CardTitle className="flex items-center gap-3">
                <User className="h-6 w-6" />
                <div className="flex-1">
                <div className="text-2xl">
                    {nurse.nome} {nurse.cognome}
                </div>
                <div className="text-sm text-muted-foreground font-normal mt-1">
                    In servizio dal {nurse.data_servizio ? new Date(nurse.data_servizio).toLocaleDateString('it-IT') : '-'}
                </div>
                </div>
                {hasIssues && (
                <Badge variant="destructive" className="gap-1">
                    <AlertTriangle className="h-3 w-3" />
                    Attenzione Richiesta
                </Badge>
                )}
                {!hasIssues && participations.length > 0 && (
                <Badge className="gap-1 bg-green-600">
                    <CheckCircle2 className="h-3 w-3" />
                    In Regola
                </Badge>
                )}
            </CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="flex items-center gap-3 p-4 bg-blue-50 rounded-lg border border-blue-200">
              <GraduationCap className="h-8 w-8 text-blue-600" />
              <div>
                <div className="text-sm text-blue-700">Totale Corsi</div>
                <div className="text-2xl font-bold text-blue-800">{latestParticipations.length}</div>
              </div>
            </div>
            <div className="flex items-center gap-3 p-4 bg-green-50 rounded-lg border border-green-200">
              <CheckCircle2 className="h-8 w-8 text-green-600" />
              <div>
                <div className="text-sm text-green-700">Corsi Validi</div>
                <div className="text-2xl font-bold text-green-800">{validParticipations.length}</div>
              </div>
            </div>
            <div className="flex items-center gap-3 p-4 bg-orange-50 rounded-lg border border-orange-200">
              <AlertTriangle className="h-8 w-8 text-orange-600" />
              <div>
                <div className="text-sm text-orange-700">Scaduti</div>
                <div className="text-2xl font-bold text-orange-800">{expiredParticipations.length}</div>
              </div>
            </div>
            <div className="flex items-center gap-3 p-4 bg-red-50 rounded-lg border border-red-200">
              <XCircle className="h-8 w-8 text-red-600" />
              <div>
                <div className="text-sm text-red-700">Mancanti</div>
                <div className="text-2xl font-bold text-red-800">{missingObligatoryCourses.length}</div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {missingObligatoryCourses.length > 0 && (
        <Card className="mb-6 shadow-sm border-red-200">
          <CardHeader className="bg-red-50">
            <CardTitle className="flex items-center gap-2 text-red-800">
              <XCircle className="h-5 w-5" />
              Corsi Obbligatori Non Completati
              <span className="ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                {missingObligatoryCourses.length}
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="space-y-3">
              {missingObligatoryCourses.map((course) => (
                <div 
                  key={course.id}
                  className="flex items-center justify-between p-4 bg-red-50 rounded-lg border border-red-200 hover:bg-red-100 transition-colors"
                >
                  <div className="flex-1">
                    <div className="font-semibold text-red-900">{course.titolo}</div>
                    <div className="text-sm text-red-700 mt-1">
                      {course.descrizione || 'Nessuna descrizione'}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant="outline" className="border-red-300 text-red-700">
                      {course.tipo_corso === 'interno' ? 'Interno' : 'Esterno'}
                    </Badge>
                    <Badge variant="outline" className="border-red-300 text-red-700">
                      Scadenza: {course.scadenza}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {expiredParticipations.length > 0 && (
        <Card className="mb-6 shadow-sm border-orange-200">
          <CardHeader className="bg-orange-50">
            <CardTitle className="flex items-center gap-2 text-orange-800">
              <AlertTriangle className="h-5 w-5" />
              Certificazioni Scadute
              <span className="ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
                {expiredParticipations.length}
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="space-y-3">
              {expiredParticipations.map((course) => {
                const expiryDate = getExpiryDate(course, course);
                return (
                  <div 
                    key={course.id}
                    className="flex items-center justify-between p-4 bg-orange-50 rounded-lg border border-orange-200 hover:bg-orange-100 transition-colors"
                  >
                    <div className="flex-1">
                      <div className="font-semibold text-orange-900">{course.titolo}</div>
                      <div className="text-sm text-orange-700 mt-1">
                        Completato il: {new Date(course.data_partecipazione).toLocaleDateString('it-IT')}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <div className="text-xs text-orange-600">Scaduto il</div>
                        <div className="text-sm font-semibold text-orange-800">
                          {expiryDate ? expiryDate.toLocaleDateString('it-IT') : '-'}
                        </div>
                      </div>
                      <Badge variant="outline" className="border-orange-300 text-orange-700">
                        {course.tipo_corso === 'interno' ? 'Interno' : 'Esterno'}
                      </Badge>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      <Card className="shadow-sm">
        <CardHeader>
            <CardTitle className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-green-600" />
            Corsi Completati e Validi
            <span className="ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                {validParticipations.length}
            </span>
            </CardTitle>
        </CardHeader>
        <CardContent>
            {validParticipations.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">
                Nessun corso valido completato
            </p>
            ) : (
            <div className="space-y-4">
                {validParticipations.map((latestPart) => {
                const course = allCourses.find(c => c.id === latestPart.id);
                if (!course) return null;
                
                // Trova tutte le partecipazioni per questo corso
                const allCourseParts = participations.filter(p => p.id === latestPart.id);
                const expiryDate = getExpiryDate(latestPart, course);
                
                return (
                    <div key={latestPart.id} className="space-y-2">
                    {/* Intestazione corso */}
                    <div className="flex items-center justify-between p-4 bg-green-50 rounded-lg border border-green-200 hover:bg-green-100 transition-colors">
                        <div className="flex-1">
                        <div className="font-semibold text-green-900">{course.titolo}</div>
                        <div className="text-sm text-green-700 mt-1">
                            Ultima partecipazione: {new Date(latestPart.data_partecipazione).toLocaleDateString('it-IT')}
                            {allCourseParts.length > 1 && (
                            <span className="ml-2 text-xs bg-green-200 px-2 py-0.5 rounded">
                                {allCourseParts.length} edizioni completate
                            </span>
                            )}
                        </div>
                        </div>
                        <div className="flex items-center gap-3">
                        {expiryDate && (
                            <div className="text-right">
                            <div className="text-xs text-green-600">Valido fino al</div>
                            <div className="text-sm font-semibold text-green-800">
                                {expiryDate.toLocaleDateString('it-IT')}
                            </div>
                            </div>
                        )}
                        {!expiryDate && (
                            <Badge className="bg-green-600">Senza Scadenza</Badge>
                        )}
                        <Badge variant="outline" className="border-green-300 text-green-700">
                            {course.tipo_corso === 'interno' ? 'Interno' : 'Esterno'}
                        </Badge>
                        {course.obbligatorieta === 'obbligatorio' && (
                            <Badge variant="outline" className="border-red-300 text-red-700">
                            Obbligatorio
                            </Badge>
                        )}
                        </div>
                    </div>
                    
                    {/* Storico edizioni (se più di una) */}
                    {allCourseParts.length > 1 && (
                        <div className="ml-8 space-y-1">
                        <div className="text-xs text-muted-foreground font-medium">Storico partecipazioni:</div>
                        {allCourseParts
                            .sort((a, b) => new Date(b.data_partecipazione) - new Date(a.data_partecipazione))
                            .map((part, idx) => (
                            <div key={idx} className="text-xs text-muted-foreground pl-4 border-l-2 border-green-200">
                                {new Date(part.data_partecipazione).toLocaleDateString('it-IT')}
                                {part.edition_data_inizio && (
                                <span className="ml-2">
                                    - Edizione: {new Date(part.edition_data_inizio).toLocaleDateString('it-IT')}
                                </span>
                                )}
                                {idx === 0 && <span className="ml-2 text-green-600 font-medium">(più recente)</span>}
                            </div>
                            ))}
                        </div>
                    )}
                    </div>
                );
                })}
            </div>
            )}
        </CardContent>
        </Card>
        {/* Dialog Modifica */}
        <Dialog open={editDialog} onOpenChange={setEditDialog}>
        <DialogContent className="bg-white dark:bg-white border-gray-200">
            <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-gray-900">
                <Edit className="h-5 w-5 text-blue-600" />
                Modifica Infermiere
            </DialogTitle>
            <DialogDescription className="text-gray-600">
                Modifica i dati dell'infermiere
            </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
            <div className="space-y-2">
                <Label htmlFor="edit-nome" className="text-gray-900">Nome *</Label>
                <Input
                id="edit-nome"
                value={editForm.nome}
                onChange={(e) => setEditForm({ ...editForm, nome: e.target.value })}
                className="bg-white"
                />
            </div>
            <div className="space-y-2">
                <Label htmlFor="edit-cognome" className="text-gray-900">Cognome *</Label>
                <Input
                id="edit-cognome"
                value={editForm.cognome}
                onChange={(e) => setEditForm({ ...editForm, cognome: e.target.value })}
                className="bg-white"
                />
            </div>
            <div className="space-y-2">
                <Label htmlFor="edit-data-servizio" className="text-gray-900">Data Inizio Servizio *</Label>
                <Input
                id="edit-data-servizio"
                type="date"
                value={editForm.data_servizio}
                onChange={(e) => setEditForm({ ...editForm, data_servizio: e.target.value })}
                className="bg-white"
                />
            </div>
            </div>
            <DialogFooter>
            <Button 
                variant="outline" 
                onClick={() => setEditDialog(false)}
                className="text-gray-900"
            >
                Annulla
            </Button>
            <Button 
                onClick={handleEditConfirm}
                className="bg-blue-600 hover:bg-blue-700"
            >
                Salva Modifiche
            </Button>
            </DialogFooter>
        </DialogContent>
        </Dialog>
    </div>
  );
}
