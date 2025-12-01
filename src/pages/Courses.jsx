import { useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Plus, Edit, Trash2, BookOpen, Search, CalendarArrowDown, CalendarArrowUp, Filter } from 'lucide-react';
import { toast } from 'sonner';
import { getCourses, createCourse, updateCourse, deleteCourse } from '@/utils/api';

export default function Courses() {
  const navigate = useNavigate();

  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(false);
  // Filtri
  const [search, setSearch] = useState('');
  const [dateFilterFrom, setDateFilterFrom] = useState('');
  const [dateFilterTo, setDateFilterTo] = useState('');
  // Dialog states
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);
  // Form states
  const [createForm, setCreateForm] = useState({
    titolo: '',
    descrizione: '',
    tipo_corso: 'interno',
    obbligatorieta: 'obbligatorio',
    scadenza: 'mai',
    is_permanente: false,
    data_inizio: '',
    data_fine: '',
  });
  const [editForm, setEditForm] = useState({
    titolo: '',
    descrizione: '',
    tipo_corso: 'interno',
    obbligatorieta: 'obbligatorio',
    scadenza: 'mai',
    is_permanente: false,
    data_inizio: '',
    data_fine: '',
  });

  useEffect(() => {
    loadCourses();
  }, []);

  const loadCourses = async () => {
    setLoading(true);
    try {
      const res = await getCourses();
      setCourses(res.data);
    } catch (error) {
      console.error('Errore caricamento corsi:', error);
      toast.error('Errore nel caricamento dei corsi');
    } finally {
      setLoading(false);
    }
  };

  const filteredCourses = courses.filter(course => {
    const matchesTitle = course.titolo.toLowerCase().includes(search.toLowerCase());
    const courseStartDate = course.data_inizio ? course.data_inizio.split('T')[0] : null;
    const matchesDateFrom = !dateFilterFrom || (courseStartDate && courseStartDate >= dateFilterFrom);
    const matchesDateTo = !dateFilterTo || (courseStartDate && courseStartDate <= dateFilterTo);
    return matchesTitle && matchesDateFrom && matchesDateTo;
  });

  const resetFilters = () => {
    setSearch('');
    setDateFilterFrom('');
    setDateFilterTo('');
  };

  const handleCreateCourse = async () => {
    if (!createForm.titolo.trim()) {
      toast.error('Il titolo è obbligatorio');
      return;
    }
    if (!createForm.is_permanente && !createForm.data_inizio) {
      toast.error('Inserisci la data inizio per i corsi non permanenti');
      return;
    }
    setLoading(true);
    try {
      const dataToSend = {
        ...createForm,
        data_inizio: createForm.is_permanente ? null : createForm.data_inizio,
        data_fine: createForm.is_permanente ? null : createForm.data_fine,
      };
      await createCourse(dataToSend);
      toast.success('Corso creato con successo');
      setCreateDialogOpen(false);
      setCreateForm({
        titolo: '',
        descrizione: '',
        tipo_corso: 'interno',
        obbligatorieta: 'obbligatorio',
        scadenza: 'mai',
        is_permanente: false,
        data_inizio: '',
        data_fine: '',
      });
      loadCourses();
    } catch (error) {
      console.error('Errore creazione corso:', error);
      toast.error(error.response?.data?.error || 'Errore nella creazione del corso');
    } finally {
      setLoading(false);
    }
  };

  const openEditCourse = (course) => {
    setEditingCourse(course);
    setEditForm({
      titolo: course.titolo || '',
      descrizione: course.descrizione || '',
      tipo_corso: course.tipo_corso || 'interno',
      obbligatorieta: course.obbligatorieta || 'obbligatorio',
      scadenza: course.scadenza || 'mai',
      is_permanente: course.is_permanente || false,
      data_inizio: course.data_inizio ? course.data_inizio.split('T')[0] : '',
      data_fine: course.data_fine ? course.data_fine.split('T')[0] : '',
    });
    setEditDialogOpen(true);
  };

  const handleUpdateCourse = async () => {
    if (!editForm.titolo.trim()) {
      toast.error('Il titolo è obbligatorio');
      return;
    }
    if (!editForm.is_permanente && !editForm.data_inizio) {
      toast.error('Inserisci la data inizio per i corsi non permanenti');
      return;
    }
    setLoading(true);
    try {
      const dataToSend = {
        ...editForm,
        data_inizio: editForm.is_permanente ? null : editForm.data_inizio,
        data_fine: editForm.is_permanente ? null : editForm.data_fine,
      };
      await updateCourse(editingCourse.id, dataToSend);
      toast.success('Corso aggiornato con successo');
      setEditDialogOpen(false);
      setEditingCourse(null);
      loadCourses();
    } catch (error) {
      console.error('Errore aggiornamento corso:', error);
      toast.error(error.response?.data?.error || 'Errore nell\'aggiornamento del corso');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteCourse = async (courseId) => {
    if (!confirm('Sei sicuro di voler eliminare questo corso? Tutte le partecipazioni correlate saranno perse.')) return;
    setLoading(true);
    try {
      await deleteCourse(courseId);
      toast.success('Corso eliminato con successo');
      loadCourses();
    } catch (error) {
      console.error('Errore eliminazione corso:', error);
      toast.error('Errore nell\'eliminazione del corso');
    } finally {
      setLoading(false);
    }
  };

  if (loading && courses.length === 0) {
    return (
      <div className="container mx-auto p-6 max-w-7xl">
        <div className="flex items-center justify-center h-64">
          <div className="text-muted-foreground">Caricamento...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 max-w-7xl">
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <BookOpen className="h-8 w-8 text-primary" />
          <h1 className="text-3xl font-bold">Gestione Corsi</h1>
        </div>
        <Button onClick={() => setCreateDialogOpen(true)} className="gap-2 bg-cyan-600 text-white">
          <Plus className="h-4 w-4" />
          Nuovo Corso
        </Button>
      </div>

      <Card className="shadow-sm">
        <CardHeader>
          <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
            <CardTitle className="text-xl flex items-center gap-2">
              Tutti i Corsi {/*  ({filteredCourses.length}) */}
            </CardTitle>

            <div className="flex flex-wrap items-center gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Cerca per titolo..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-10 w-64 max-w-xs"
                />
              </div>

              <div className="flex items-center gap-2">
                <CalendarArrowDown className="h-4 w-4 text-cyan-700" />
                <Input
                  type="date"
                  value={dateFilterFrom}
                  onChange={(e) => setDateFilterFrom(e.target.value)}
                  className="w-32"
                />
              </div>

              <div className="flex items-center gap-2">
                <CalendarArrowUp className="h-4 w-4 text-cyan-700" />
                <Input
                  type="date"
                  value={dateFilterTo}
                  onChange={(e) => setDateFilterTo(e.target.value)}
                  className="w-32"
                />
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={resetFilters}
                className="gap-1 h-9 hover:bg-cyan-700 text-white bg-cyan-600"
              >
                <Filter className="h-4 w-4" />
                Pulisci
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[30%]">Titolo</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Obbligatorietà</TableHead>
                  <TableHead>Scadenza</TableHead>
                  <TableHead>Periodo</TableHead>
                  <TableHead className="text-right">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredCourses.map((course) => (
                  <TableRow key={course.id} className="hover:bg-muted/50">
                    <TableCell className="font-medium cursor-pointer hover:text-cyan-600" onClick={() => navigate(`/courses/${course.id}`)}>
                      <div>
                        <div>{course.titolo}</div>
                        {course.descrizione && (
                          <div className="text-sm text-muted-foreground line-clamp-2">
                            {course.descrizione}
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {course.tipo_corso === 'esterno' ? 'Esterno' : 'Interno'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={course.obbligatorieta === 'obbligatorio' ? 'default' : 'secondary'}>
                        {course.obbligatorieta === 'obbligatorio' ? 'Obbligatorio' : 'Facoltativo'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="text-xs">
                        {course.scadenza === 'mai' ? 'Mai' : course.scadenza}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm space-y-1">
                        {course.is_permanente ? (
                          <Badge variant="outline" className="text-xs">
                            Corso Permanente
                          </Badge>
                        ) : (
                          <>
                            {course.data_inizio && (
                              <div className="font-medium">
                                {new Date(course.data_inizio).toLocaleDateString('it-IT')}
                              </div>
                            )}
                            {course.data_fine && (
                              <div className="text-muted-foreground text-xs">
                                fino al {new Date(course.data_fine).toLocaleDateString('it-IT')}
                              </div>
                            )}
                            {!course.data_inizio && !course.data_fine && (
                              <span className="text-muted-foreground">N/D</span>
                            )}
                          </>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 hover:text-cyan-600 hover:bg-cyan-50"
                          onClick={() => openEditCourse(course)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive hover:text-red-500 hover:bg-red-50"
                          onClick={() => handleDeleteCourse(course.id)}
                          disabled={loading}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            {filteredCourses.length === 0 && !loading && (
              <div className="text-center py-12">
                <BookOpen className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">
                  {search || dateFilterFrom || dateFilterTo
                    ? 'Nessun corso trovato'
                    : 'Nessun corso disponibile'
                  }
                </h3>
                <p className="text-muted-foreground mb-6">
                  {search || dateFilterFrom || dateFilterTo
                    ? 'Prova a modificare i criteri di ricerca.'
                    : 'Crea il tuo primo corso!'
                  }
                </p>
                {(!search && !dateFilterFrom && !dateFilterTo) && (
                  <Button onClick={() => setCreateDialogOpen(true)}>
                    Crea il primo corso
                  </Button>
                )}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Dialog Crea Corso */}
      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent className="bg-white border border-gray-200 max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5 text-cyan-600" />
              Nuovo Corso
            </DialogTitle>
            <DialogDescription>Inserisci i dettagli del nuovo corso</DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="create-titolo">Titolo *</Label>
              <Input
                id="create-titolo"
                value={createForm.titolo}
                onChange={(e) => setCreateForm({ ...createForm, titolo: e.target.value })}
                placeholder="Es. BLS Base"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="create-descrizione">Descrizione</Label>
              <Input
                id="create-descrizione"
                value={createForm.descrizione}
                onChange={(e) => setCreateForm({ ...createForm, descrizione: e.target.value })}
                placeholder="Descrizione opzionale del corso"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>Tipo corso</Label>
                <Select
                  value={createForm.tipo_corso}
                  onValueChange={(value) => setCreateForm({ ...createForm, tipo_corso: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-white border shadow-lg z-[9999]">
                    <SelectItem value="interno">Interno</SelectItem>
                    <SelectItem value="esterno">Esterno</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Obbligatorietà</Label>
                <Select
                  value={createForm.obbligatorieta}
                  onValueChange={(value) => setCreateForm({ ...createForm, obbligatorieta: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-white border shadow-lg z-[9999]">
                    <SelectItem value="obbligatorio">Obbligatorio</SelectItem>
                    <SelectItem value="facoltativo">Facoltativo</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Scadenza</Label>
                <Select
                  value={createForm.scadenza}
                  onValueChange={(value) => setCreateForm({ ...createForm, scadenza: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-white border shadow-lg z-[9999]">
                    <SelectItem value="mai">Mai</SelectItem>
                    <SelectItem value="2 anni">2 anni</SelectItem>
                    <SelectItem value="4 anni">4 anni</SelectItem>
                    <SelectItem value="5 anni">5 anni</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2 p-3 bg-gray-50 rounded-md border">
                <Checkbox
                  id="create-permanente"
                  checked={createForm.is_permanente}
                  onCheckedChange={(checked) => {
                    setCreateForm({
                      ...createForm,
                      is_permanente: checked === true,
                      data_inizio: checked === true ? '' : createForm.data_inizio,
                      data_fine: checked === true ? '' : createForm.data_fine,
                    });
                  }}
                />
                <Label htmlFor="create-permanente" className="text-sm font-medium cursor-pointer">
                  Corso a edizioni (permanente)
                </Label>
              </div>
            </div>

            {!createForm.is_permanente && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="create-data-inizio">Data Inizio Corso *</Label>
                  <Input
                    id="create-data-inizio"
                    type="date"
                    value={createForm.data_inizio}
                    onChange={(e) => setCreateForm({ ...createForm, data_inizio: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="create-data-fine">Data Fine Corso</Label>
                  <Input
                    id="create-data-fine"
                    type="date"
                    value={createForm.data_fine}
                    onChange={(e) => setCreateForm({ ...createForm, data_fine: e.target.value })}
                  />
                </div>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setCreateDialogOpen(false)}
              disabled={loading}
            >
              Annulla
            </Button>
            <Button
              onClick={handleCreateCourse}
              disabled={!createForm.titolo.trim() || loading}
              className = "text-white bg-cyan-600 hover:bg-cyan-700"  
            >
              {loading ? 'Creazione...' : 'Crea Corso'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog Modifica Corso */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="bg-white border border-gray-200 max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Edit className="h-5 w-5 text-cyan-600" />
              Modifica Corso
            </DialogTitle>
            <DialogDescription>
              Modifica le informazioni del corso. Le date sono modificabili solo se il corso non è permanente.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-titolo">Titolo *</Label>
              <Input
                id="edit-titolo"
                value={editForm.titolo}
                onChange={(e) => setEditForm({ ...editForm, titolo: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-descrizione">Descrizione</Label>
              <Input
                id="edit-descrizione"
                value={editForm.descrizione}
                onChange={(e) => setEditForm({ ...editForm, descrizione: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>Tipo corso</Label>
                <Select
                  value={editForm.tipo_corso}
                  onValueChange={(value) => setEditForm({ ...editForm, tipo_corso: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-white border shadow-lg z-[9999]">
                    <SelectItem value="interno">Interno</SelectItem>
                    <SelectItem value="esterno">Esterno</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Obbligatorietà</Label>
                <Select
                  value={editForm.obbligatorieta}
                  onValueChange={(value) => setEditForm({ ...editForm, obbligatorieta: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-white border shadow-lg z-[9999]">
                    <SelectItem value="obbligatorio">Obbligatorio</SelectItem>
                    <SelectItem value="facoltativo">Facoltativo</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Scadenza</Label>
                <Select
                  value={editForm.scadenza}
                  onValueChange={(value) => setEditForm({ ...editForm, scadenza: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-white border shadow-lg z-[9999]">
                    <SelectItem value="mai">Mai</SelectItem>
                    <SelectItem value="2 anni">2 anni</SelectItem>
                    <SelectItem value="4 anni">4 anni</SelectItem>
                    <SelectItem value="5 anni">5 anni</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2 p-3 bg-gray-50 rounded-md border">
                <Checkbox
                  id="edit-permanente"
                  checked={editForm.is_permanente}
                  onCheckedChange={(checked) => {
                    setEditForm({
                      ...editForm,
                      is_permanente: checked === true,
                      data_inizio: checked === true ? '' : editForm.data_inizio,
                      data_fine: checked === true ? '' : editForm.data_fine,
                    });
                  }}
                />
                <Label htmlFor="edit-permanente" className="text-sm font-medium cursor-pointer">
                  Corso a edizioni (permanente)
                </Label>
              </div>
            </div>

            {!editForm.is_permanente && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-data-inizio">Data Inizio Corso *</Label>
                  <Input
                    id="edit-data-inizio"
                    type="date"
                    value={editForm.data_inizio}
                    onChange={(e) => setEditForm({ ...editForm, data_inizio: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-data-fine">Data Fine Corso</Label>
                  <Input
                    id="edit-data-fine"
                    type="date"
                    value={editForm.data_fine}
                    onChange={(e) => setEditForm({ ...editForm, data_fine: e.target.value })}
                  />
                </div>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setEditDialogOpen(false)}
              disabled={loading}
            >
              Annulla
            </Button>
            <Button
              onClick={handleUpdateCourse}
              disabled={!editForm.titolo.trim() || loading}
              className = "text-white bg-cyan-600 hover:bg-cyan-700"
            >
              {loading ? 'Salvataggio...' : 'Salva modifiche'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
