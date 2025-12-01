import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { ArrowLeft, BookOpen, Calendar, Users, AlertTriangle, CheckCircle2, XCircle, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { getCourseById, createCourseEdition, deleteEdition } from '@/utils/api';

export default function CourseDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isEditionDialogOpen, setIsEditionDialogOpen] = useState(false);
  const [editionForm, setEditionForm] = useState({
    data_inizio: '',
    data_fine: '',
    note: '',
  });
  const [deleteDialog, setDeleteDialog] = useState({ open: false, edition: null });

  useEffect(() => {
    loadCourse();
  }, [id]);

  const loadCourse = async () => {
    try {
      const res = await getCourseById(id);
      setCourse(res.data);
    } catch (error) {
      console.error('Errore nel caricamento:', error);
      toast.error('Errore nel caricamento dei dati');
      navigate('/courses');
    } finally {
      setLoading(false);
    }
  };

  const handleAddEdition = async (e) => {
    e.preventDefault();
    
    if (editionForm.data_fine && editionForm.data_inizio) {
      const dataInizio = new Date(editionForm.data_inizio);
      const dataFine = new Date(editionForm.data_fine);
      
      if (dataFine < dataInizio) {
        toast.error('Data non valida', {
          description: 'La data di fine non può essere antecedente alla data di inizio',
        });
        return;
      }
    }

    try {
      await createCourseEdition(id, editionForm);
      setEditionForm({ data_inizio: '', data_fine: '', note: '' });
      setIsEditionDialogOpen(false);
      loadCourse();
      toast.success('Edizione aggiunta', {
        description: 'La nuova edizione è stata registrata con successo',
      });
    } catch (error) {
      console.error('Errore nella creazione edizione:', error);
      toast.error('Errore nell\'aggiunta dell\'edizione');
    }
  };

  const handleDeleteEdition = async () => {
    try {
      await deleteEdition(deleteDialog.edition.id);
      loadCourse();
      toast.success('Edizione eliminata');
    } catch (error) {
      console.error('Errore:', error);
      toast.error('Errore nell\'eliminazione');
    } finally {
      setDeleteDialog({ open: false, edition: null });
    }
  };

  const isParticipationExpired = (dataPartecipazione, scadenza) => {
    if (scadenza === 'mai') return false;
    
    const yearsMap = { '2 anni': 2, '4 anni': 4, '5 anni': 5 };
    const years = yearsMap[scadenza];
    
    if (!years) return false;
    
    const partDate = new Date(dataPartecipazione);
    const expiryDate = new Date(partDate);
    expiryDate.setFullYear(expiryDate.getFullYear() + years);
    
    return new Date() > expiryDate;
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

  if (!course) return null;

  // Controlli di sicurezza per evitare errori
  const participations = course.participations || [];
  const editions = course.editions || [];
  const missingNurses = course.missing_nurses || [];

  const participatedNurseIds = new Set(participations.map(p => p.nurse_id));
  const validParticipations = participations.filter(p => !isParticipationExpired(p.data_partecipazione, course.scadenza));
  const expiredParticipations = participations.filter(p => isParticipationExpired(p.data_partecipazione, course.scadenza));

  return (
    <div className="container mx-auto p-6 max-w-7xl">
      <Button 
        onClick={() => navigate('/courses')} 
        variant="ghost" 
        className="mb-6"
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        Torna alla lista
      </Button>

      <Card className="mb-6 shadow-sm">
        <CardHeader className="bg-gradient-to-r from-cyan-50 to-blue-50">
          <CardTitle className="flex items-center gap-3">
            <BookOpen className="h-6 w-6" />
            <div className="flex-1">
              <div className="text-2xl">{course.titolo}</div>
              {course.descrizione && (
                <div className="text-sm text-muted-foreground font-normal mt-1">
                  {course.descrizione}
                </div>
              )}
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="flex items-center gap-3 p-4 bg-muted/50 rounded-lg">
              <div>
                <div className="text-sm text-muted-foreground">Tipo</div>
                <div className="text-lg font-semibold capitalize">{course.tipo_corso}</div>
              </div>
            </div>
            <div className="flex items-center gap-3 p-4 bg-muted/50 rounded-lg">
              <div>
                <div className="text-sm text-muted-foreground">Obbligatorietà</div>
                <div className="text-lg font-semibold capitalize">{course.obbligatorieta}</div>
              </div>
            </div>
            <div className="flex items-center gap-3 p-4 bg-muted/50 rounded-lg">
              <div>
                <div className="text-sm text-muted-foreground">Scadenza</div>
                <div className="text-lg font-semibold">{course.scadenza}</div>
              </div>
            </div>
            <div className="flex items-center gap-3 p-4 bg-muted/50 rounded-lg">
              <Users className="h-8 w-8 text-primary" />
              <div>
                <div className="text-sm text-muted-foreground">Partecipazioni</div>
                <div className="text-2xl font-bold">{participations.length}</div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {course.is_permanente && (
        <Card className="mb-6 shadow-sm">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Edizioni del Corso
              </CardTitle>
              <Dialog open={isEditionDialogOpen} onOpenChange={setIsEditionDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="bg-cyan-600 hover:bg-cyan-700 gap-2">
                    <Plus className="h-4 w-4" />
                    Nuova Edizione
                  </Button>
                </DialogTrigger>
                <DialogContent className="bg-white dark:bg-white border-gray-200">
                  <DialogHeader>
                    <DialogTitle className="text-gray-900">Aggiungi Edizione</DialogTitle>
                    <DialogDescription className="text-gray-600">
                      Crea una nuova edizione per questo corso
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleAddEdition}>
                    <div className="space-y-4 py-4">
                      <div className="space-y-2">
                        <Label htmlFor="data_inizio" className="text-gray-900">Data Inizio *</Label>
                        <Input
                          id="data_inizio"
                          type="date"
                          value={editionForm.data_inizio}
                          onChange={(e) => setEditionForm({ ...editionForm, data_inizio: e.target.value })}
                          required
                          className="bg-white"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="data_fine" className="text-gray-900">Data Fine</Label>
                        <Input
                          id="data_fine"
                          type="date"
                          value={editionForm.data_fine}
                          onChange={(e) => setEditionForm({ ...editionForm, data_fine: e.target.value })}
                          className="bg-white"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="note" className="text-gray-900">Note</Label>
                        <Input
                          id="note"
                          placeholder="Note aggiuntive (opzionale)"
                          value={editionForm.note}
                          onChange={(e) => setEditionForm({ ...editionForm, note: e.target.value })}
                          className="bg-white"
                        />
                      </div>
                    </div>
                    <DialogFooter>
                      <Button type="submit" className="bg-cyan-600 hover:bg-cyan-700">
                        Aggiungi Edizione
                      </Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>
            </div>
          </CardHeader>
          <CardContent>
            {editions.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">
                Nessuna edizione registrata. Aggiungi la prima edizione.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Data Inizio</TableHead>
                    <TableHead>Data Fine</TableHead>
                    <TableHead>Note</TableHead>
                    <TableHead className="text-right">Azioni</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {editions.map((edition) => (
                    <TableRow key={edition.id}>
                      <TableCell>{new Date(edition.data_inizio).toLocaleDateString('it-IT')}</TableCell>
                      <TableCell>
                        {edition.data_fine ? new Date(edition.data_fine).toLocaleDateString('it-IT') : '-'}
                      </TableCell>
                      <TableCell>{edition.note || '-'}</TableCell>
                      <TableCell className="text-right">
                        <Button
                          onClick={() => setDeleteDialog({ open: true, edition })}
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive hover:bg-destructive/10"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}

      {course.obbligatorieta === 'obbligatorio' && missingNurses.length > 0 && (
        <Card className="mb-6 shadow-sm border-red-200">
          <CardHeader className="bg-red-50">
            <CardTitle className="flex items-center gap-2 text-red-800">
              <AlertTriangle className="h-5 w-5" />
              Infermieri che non hanno completato il corso
              <span className="ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                {missingNurses.length}
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {missingNurses.map((nurse) => (
                <div 
                  key={nurse.id}
                  className="flex items-center gap-2 p-3 bg-red-50 rounded-lg border border-red-200"
                >
                  <XCircle className="h-4 w-4 text-red-600 flex-shrink-0" />
                  <span className="text-sm font-medium text-red-900">
                    {nurse.nome} {nurse.cognome}
                  </span>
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
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Infermiere</TableHead>
                  <TableHead>Data Partecipazione</TableHead>
                  <TableHead>Data Scadenza</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {expiredParticipations.map((p) => {
                  const partDate = new Date(p.data_partecipazione);
                  const yearsMap = { '2 anni': 2, '4 anni': 4, '5 anni': 5 };
                  const years = yearsMap[course.scadenza];
                  const expiryDate = new Date(partDate);
                  expiryDate.setFullYear(expiryDate.getFullYear() + years);

                  return (
                    <TableRow key={p.id} className="bg-orange-50/50">
                      <TableCell className="font-medium">
                        {p.nurse_nome} {p.nurse_cognome}
                      </TableCell>
                      <TableCell>{new Date(p.data_partecipazione).toLocaleDateString('it-IT')}</TableCell>
                      <TableCell className="text-orange-700 font-medium">
                        {expiryDate.toLocaleDateString('it-IT')}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-green-600" />
            Partecipazioni Valide
            <span className="ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
              {validParticipations.length}
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {validParticipations.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">
              Nessuna partecipazione valida registrata
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Infermiere</TableHead>
                  <TableHead>Data Partecipazione</TableHead>
                  {course.is_permanente && <TableHead>Edizione</TableHead>}
                  {course.scadenza !== 'mai' && <TableHead>Valido fino al</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {validParticipations.map((p) => {
                  let expiryDate = null;
                  if (course.scadenza !== 'mai') {
                    const partDate = new Date(p.data_partecipazione);
                    const yearsMap = { '2 anni': 2, '4 anni': 4, '5 anni': 5 };
                    const years = yearsMap[course.scadenza];
                    if (years) {
                      expiryDate = new Date(partDate);
                      expiryDate.setFullYear(expiryDate.getFullYear() + years);
                    }
                  }

                  return (
                    <TableRow key={p.id}>
                      <TableCell className="font-medium">
                        {p.nurse_nome} {p.nurse_cognome}
                      </TableCell>
                      <TableCell>{new Date(p.data_partecipazione).toLocaleDateString('it-IT')}</TableCell>
                      {course.is_permanente && (
                        <TableCell>
                          {p.edition_data_inizio 
                            ? `${new Date(p.edition_data_inizio).toLocaleDateString('it-IT')}${p.edition_data_fine ? ` - ${new Date(p.edition_data_fine).toLocaleDateString('it-IT')}` : ''}`
                            : '-'}
                        </TableCell>
                      )}
                      {course.scadenza !== 'mai' && (
                        <TableCell className="text-green-700 font-medium">
                          {expiryDate ? expiryDate.toLocaleDateString('it-IT') : '-'}
                        </TableCell>
                      )}
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <AlertDialog open={deleteDialog.open} onOpenChange={(open) => setDeleteDialog({ open, edition: null })}>
        <AlertDialogContent className="bg-white dark:bg-white border-gray-200">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-gray-900">
              <Trash2 className="h-5 w-5 text-red-600" />
              Conferma Eliminazione
            </AlertDialogTitle>
            <AlertDialogDescription className="text-gray-600">
              Sei sicuro di voler eliminare questa edizione? Le partecipazioni associate rimarranno.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-white hover:bg-gray-100 text-gray-900 border-gray-300">
              Annulla
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteEdition}
              className="bg-red-600 text-white hover:bg-red-700"
            >
              Elimina
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
