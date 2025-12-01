import { useState, useEffect, Fragment } from 'react';
import { useNavigate } from 'react-router-dom';
import { Combobox, Transition } from '@headlessui/react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Plus,
  Edit,
  Trash2,
  Users,
  Calendar,
  Search,
  Filter,
  User,
  UserCheck,
  Check,
  ChevronDown,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  getParticipations,
  getNurses,
  getCourses,
  getCourseEditions,
  createParticipation,
  updateParticipation,
  deleteParticipation,
} from '@/utils/api';

// Componente Autocomplete Headless UI
function Autocomplete({ items, selected, setSelected, displayFn, placeholder }) {
  const [query, setQuery] = useState('');

  const filteredItems =
    query === ''
      ? items
      : items.filter((item) =>
          displayFn(item).toLowerCase().includes(query.toLowerCase())
        );

  return (
    <Combobox value={selected} onChange={setSelected}>
      <div className="relative mt-1">
        <Combobox.Input
          className="w-full border border-input bg-background px-3 py-2 pr-10 text-sm ring-offset-background rounded-md focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          onChange={(event) => setQuery(event.target.value)}
          displayValue={(item) => (item ? displayFn(item) : '')}
          placeholder={placeholder}
        />
        <Combobox.Button className="absolute inset-y-0 right-0 flex items-center pr-2">
          <ChevronDown className="h-4 w-4 text-muted-foreground" />
        </Combobox.Button>

        <Transition
          as={Fragment}
          leave="transition ease-in duration-100"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
          afterLeave={() => setQuery('')}
        >
          <Combobox.Options className="absolute z-[9999] mt-1 max-h-60 w-full overflow-auto rounded-md bg-white text-popover-foreground py-1 shadow-lg ring-1 ring-popover ring-opacity-5 focus:outline-none">
            {filteredItems.length === 0 ? (
              <div className="relative cursor-default select-none py-2 px-4 text-sm text-muted-foreground">
                Nessun elemento trovato.
              </div>
            ) : (
              filteredItems.map((item) => (
                <Combobox.Option
                  key={item.id}
                  className={({ active }) =>
                    `relative cursor-pointer select-none py-2 pl-10 pr-4 text-sm ${
                      active
                        ? 'bg-accent text-accent-foreground'
                        : 'text-foreground'
                    }`
                  }
                  value={item}
                >
                  {({ selected: isSelected, active }) => (
                    <>
                      <span
                        className={`block truncate font-normal ${
                          isSelected ? 'font-medium' : 'font-normal'
                        }`}
                      >
                        {displayFn(item)}
                      </span>
                      {isSelected && (
                        <span
                          className={`absolute inset-y-0 left-0 flex items-center pl-3 ${
                            active ? 'text-accent-foreground' : 'text-primary'
                          }`}
                        >
                          <Check className="h-4 w-4" />
                        </span>
                      )}
                    </>
                  )}
                </Combobox.Option>
              ))
            )}
          </Combobox.Options>
        </Transition>
      </div>
    </Combobox>
  );
}

export default function Participations() {
  const navigate = useNavigate();
  const [participations, setParticipations] = useState([]);
  const [nurses, setNurses] = useState([]);
  const [courses, setCourses] = useState([]);
  const [editions, setEditions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingRelated, setLoadingRelated] = useState(false);

  // Filtri
  const [search, setSearch] = useState('');
  const [dateFilterFrom, setDateFilterFrom] = useState('');
  const [dateFilterTo, setDateFilterTo] = useState('');

  // Dialog states
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingParticipation, setEditingParticipation] = useState(null);

  // Form create states
  const [createSelectedNurse, setCreateSelectedNurse] = useState(null);
  const [createSelectedCourse, setCreateSelectedCourse] = useState(null);
  const [createEditionId, setCreateEditionId] = useState('');
  const [createDate, setCreateDate] = useState('');

  // Form edit states
  const [editSelectedNurse, setEditSelectedNurse] = useState(null);
  const [editSelectedCourse, setEditSelectedCourse] = useState(null);
  const [editEditionId, setEditEditionId] = useState('');
  const [editDate, setEditDate] = useState('');

  useEffect(() => {
    loadAll();
  }, []);

  const loadAll = async () => {
    setLoadingRelated(true);
    try {
      const [participationsRes, nursesRes, coursesRes] = await Promise.all([
        getParticipations(),
        getNurses(),
        getCourses(),
      ]);
      setParticipations(participationsRes.data);
      setNurses(nursesRes.data);
      setCourses(coursesRes.data);
    } catch (error) {
      console.error('Errore caricamento dati:', error);
      toast.error('Errore nel caricamento dei dati');
    } finally {
      setLoadingRelated(false);
    }
  };

  const loadEditionsForCourse = async (courseId) => {
    if (!courseId) {
      setEditions([]);
      return;
    }
    try {
      const res = await getCourseEditions(courseId);
      setEditions(res.data);
    } catch (error) {
      console.error('Errore caricamento edizioni:', error);
      setEditions([]);
    }
  };

  const filteredParticipations = participations.filter((p) => {
    const nurseName = `${p.nurse_cognome} ${p.nurse_nome}`.toLowerCase();
    const matchesSearch =
      nurseName.includes(search.toLowerCase()) ||
      p.course_titolo.toLowerCase().includes(search.toLowerCase());

    const partDate = p.data_partecipazione.split('T')[0];
    const matchesDateFrom = !dateFilterFrom || partDate >= dateFilterFrom;
    const matchesDateTo = !dateFilterTo || partDate <= dateFilterTo;

    return matchesSearch && matchesDateFrom && matchesDateTo;
  });

  const resetFilters = () => {
    setSearch('');
    setDateFilterFrom('');
    setDateFilterTo('');
  };

  const handleCreateParticipation = async () => {
    if (!createSelectedNurse || !createSelectedCourse || !createDate) {
      toast.error('Compila tutti i campi obbligatori');
      return;
    }

    const payload = {
      nurse_id: createSelectedNurse.id,
      course_id: createSelectedCourse.id,
      edition_id: createEditionId || null,
      data_partecipazione: createDate,
    };

    setLoading(true);
    try {
      await createParticipation(payload);
      toast.success('Partecipazione creata con successo');
      setCreateDialogOpen(false);
      setCreateSelectedNurse(null);
      setCreateSelectedCourse(null);
      setCreateEditionId('');
      setCreateDate('');
      setEditions([]);
      loadAll();
    } catch (error) {
      console.error('Errore creazione:', error);
      toast.error(error.response?.data?.error || 'Errore nella creazione');
    } finally {
      setLoading(false);
    }
  };

  const openEditParticipation = async (participation) => {
    const nurse = nurses.find((n) => n.id === participation.nurse_id);
    const course = courses.find((c) => c.id === participation.course_id);

    setEditingParticipation(participation);
    setEditSelectedNurse(nurse || null);
    setEditSelectedCourse(course || null);
    setEditEditionId(participation.edition_id ? String(participation.edition_id) : '');
    setEditDate(participation.data_partecipazione.split('T')[0]);

    if (course) {
      await loadEditionsForCourse(course.id);
    }

    setEditDialogOpen(true);
  };

  const handleUpdateParticipation = async () => {
    if (!editSelectedNurse || !editSelectedCourse || !editDate) {
      toast.error('Compila tutti i campi obbligatori');
      return;
    }

    const payload = {
      nurse_id: editSelectedNurse.id,
      course_id: editSelectedCourse.id,
      edition_id: editEditionId || null,
      data_partecipazione: editDate,
    };

    setLoading(true);
    try {
      await updateParticipation(editingParticipation.id, payload);
      toast.success('Partecipazione aggiornata');
      setEditDialogOpen(false);
      setEditingParticipation(null);
      setEditSelectedNurse(null);
      setEditSelectedCourse(null);
      setEditEditionId('');
      setEditDate('');
      setEditions([]);
      loadAll();
    } catch (error) {
      console.error('Errore aggiornamento:', error);
      toast.error(error.response?.data?.error || 'Errore nell\'aggiornamento');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteParticipation = async (id) => {
    if (!confirm('Sei sicuro?')) return;
    setLoading(true);
    try {
      await deleteParticipation(id);
      toast.success('Partecipazione eliminata');
      loadAll();
    } catch (error) {
      toast.error('Errore eliminazione');
    } finally {
      setLoading(false);
    }
  };

  if (loadingRelated && participations.length === 0) {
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
          <UserCheck className="h-8 w-8 text-primary" />
          <h1 className="text-3xl font-bold">Gestione Partecipazioni</h1>
        </div>
        <Button onClick={() => setCreateDialogOpen(true)} className="gap-2 text-white bg-cyan-600 hover:bg-cyan-700">
          <Plus className="h-4 w-4" />
          Nuova Partecipazione
        </Button>
      </div>

      <Card className="shadow-sm">
        <CardHeader>
          <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
            <CardTitle className="text-xl flex items-center gap-2">
              Tutte le Partecipazioni
            </CardTitle>
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Cerca infermiere o corso..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-10 w-64 max-w-xs"
                />
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <Input type="date" value={dateFilterFrom} onChange={(e) => setDateFilterFrom(e.target.value)} className="w-32" />
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <Input type="date" value={dateFilterTo} onChange={(e) => setDateFilterTo(e.target.value)} className="w-32" />
              </div>
              <Button variant="outline" size="sm" onClick={resetFilters} className="gap-1 h-9 text-white bg-cyan-600 hover:bg-cyan-700">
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
                  <TableHead className="w-[25%]">Infermiere</TableHead>
                  <TableHead className="w-[30%]">Corso</TableHead>
                  <TableHead>Data Partecipazione</TableHead>
                  <TableHead>Edizione</TableHead>
                  <TableHead className="text-right">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredParticipations.map((p) => (
                  <TableRow key={p.id} className="hover:bg-muted/50">
                    <TableCell className="font-medium cursor-pointer text-primary hover:hover:text-cyan-700" onClick={() => navigate(`/nurses/${p.nurse_id}`)}>
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4" />
                        <span>{p.nurse_cognome} {p.nurse_nome}</span>
                      </div>
                    </TableCell>
                    <TableCell className="cursor-pointer text-primary hover:text-cyan-700" onClick={() => navigate(`/courses/${p.course_id}`)}>
                      <div>
                        <div className="font-medium">{p.course_titolo}</div>
                        {p.course_descrizione && <div className="text-sm text-muted-foreground line-clamp-1">{p.course_descrizione}</div>}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="font-medium">{new Date(p.data_partecipazione).toLocaleDateString('it-IT')}</div>
                    </TableCell>
                    <TableCell>
                      {p.edition_data_inizio ? (
                        <Badge variant="outline" className="text-xs">
                          {new Date(p.edition_data_inizio).toLocaleDateString('it-IT')}
                          {p.edition_data_fine && ` - ${new Date(p.edition_data_fine).toLocaleDateString('it-IT')}`}
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground text-sm">N/D</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button variant="ghost" size="icon" className="h-8 w-8 hover:text-cyan-700 hover:bg-cyan-50" onClick={() => openEditParticipation(p)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-red-700 hover:bg-red-50" onClick={() => handleDeleteParticipation(p.id)} disabled={loading}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {filteredParticipations.length === 0 && !loading && (
              <div className="text-center py-12">
                <Users className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">
                  {search || dateFilterFrom || dateFilterTo ? 'Nessuna partecipazione trovata' : 'Nessuna partecipazione disponibile'}
                </h3>
                <p className="text-muted-foreground mb-6">
                  {search || dateFilterFrom || dateFilterTo ? 'Prova a modificare i criteri di ricerca.' : 'Crea la tua prima partecipazione!'}
                </p>
                {(!search && !dateFilterFrom && !dateFilterTo) && (
                  <Button onClick={() => setCreateDialogOpen(true)}>Crea prima partecipazione</Button>
                )}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Dialog Crea */}
      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent className="bg-white border border-gray-200 max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5 text-cyan-600" />
              Nuova Partecipazione
            </DialogTitle>
            <DialogDescription>Inserisci i dettagli della partecipazione</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Infermiere *</Label>
              <Autocomplete
                items={nurses}
                selected={createSelectedNurse}
                setSelected={setCreateSelectedNurse}
                displayFn={(n) => `${n.cognome}, ${n.nome}`}
                placeholder="Cerca infermiere..."
              />
            </div>
            <div className="space-y-2">
              <Label>Corso *</Label>
              <Autocomplete
                items={courses}
                selected={createSelectedCourse}
                setSelected={(course) => {
                  setCreateSelectedCourse(course);
                  setCreateEditionId('');
                  if (course && course.is_permanente) {
                    loadEditionsForCourse(course.id);
                  } else {
                    setEditions([]);
                  }
                }}
                displayFn={(c) => c.titolo}
                placeholder="Cerca corso..."
              />
            </div>
            {createSelectedCourse?.is_permanente && editions.length > 0 && (
              <div className="space-y-2">
                <Label>Edizione</Label>
                <Select value={createEditionId} onValueChange={setCreateEditionId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Seleziona edizione" />
                  </SelectTrigger>
                  <SelectContent className="bg-background border shadow-lg z-[99999] backdrop-blur-sm">
                    {editions.map((ed) => (
                      <SelectItem key={ed.id} value={String(ed.id)}>
                        {new Date(ed.data_inizio).toLocaleDateString('it-IT')}
                        {ed.data_fine && ` - ${new Date(ed.data_fine).toLocaleDateString('it-IT')}`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="space-y-2">
              <Label>Data Partecipazione *</Label>
              <Input type="date" value={createDate} onChange={(e) => setCreateDate(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateDialogOpen(false)} disabled={loading}>
              Annulla
            </Button>
            <Button
              onClick={handleCreateParticipation}
              disabled={!createSelectedNurse || !createSelectedCourse || !createDate || loading}
              className = "text-white bg-cyan-600 hover:bg-cyan-700"
            >
              {loading ? 'Creazione...' : 'Crea Partecipazione'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog Modifica - identico al create */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="bg-white border border-gray-200 max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Edit className="h-5 w-5 text-cyan-600" />
              Modifica Partecipazione
            </DialogTitle>
            <DialogDescription>Modifica i dettagli della partecipazione</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Infermiere *</Label>
              <Autocomplete
                items={nurses}
                selected={editSelectedNurse}
                setSelected={setEditSelectedNurse}
                displayFn={(n) => `${n.cognome}, ${n.nome}`}
                placeholder="Cerca infermiere..."
              />
            </div>
            <div className="space-y-2">
              <Label>Corso *</Label>
              <Autocomplete
                items={courses}
                selected={editSelectedCourse}
                setSelected={(course) => {
                  setEditSelectedCourse(course);
                  setEditEditionId('');
                  if (course && course.is_permanente) {
                    loadEditionsForCourse(course.id);
                  } else {
                    setEditions([]);
                  }
                }}
                displayFn={(c) => c.titolo}
                placeholder="Cerca corso..."
              />
            </div>
            {editSelectedCourse?.is_permanente && editions.length > 0 && (
              <div className="space-y-2">
                <Label>Edizione</Label>
                <Select value={editEditionId} onValueChange={setEditEditionId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Seleziona edizione" />
                  </SelectTrigger>
                  <SelectContent className="bg-white border shadow-lg z-[99999] backdrop-blur-sm">
                    {editions.map((ed) => (
                      <SelectItem key={ed.id} value={String(ed.id)}>
                        {new Date(ed.data_inizio).toLocaleDateString('it-IT')}
                        {ed.data_fine && ` - ${new Date(ed.data_fine).toLocaleDateString('it-IT')}`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="space-y-2">
              <Label>Data Partecipazione *</Label>
              <Input type="date" value={editDate} onChange={(e) => setEditDate(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialogOpen(false)} disabled={loading}>
              Annulla
            </Button>
            <Button
              onClick={handleUpdateParticipation}
              disabled={!editSelectedNurse || !editSelectedCourse || !editDate || loading}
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
