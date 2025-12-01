import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Trash2,
  Download,
  UserPlus,
  Users,
  Search,
  ArrowUpDown,
  Edit,
} from 'lucide-react';
import { toast } from 'sonner';
import { getNurses, createNurse, deleteNurse, updateNurse } from '@/utils/api';
import { exportToCSV } from '@/utils/exportCSV';

export default function Nurses() {
  const navigate = useNavigate();
  const [nurses, setNurses] = useState([]);
  const [filteredNurses, setFilteredNurses] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortConfig, setSortConfig] = useState({ key: 'cognome', direction: 'asc' });

  const [loading, setLoading] = useState(false);

  // Dialog aggiunta
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    nome: '',
    cognome: '',
    data_servizio: '',
  });

  // Dialog elimina
  const [deleteDialog, setDeleteDialog] = useState({ open: false, nurse: null });

  // Dialog modifica
  const [editDialog, setEditDialog] = useState({ open: false, nurse: null });
  const [editForm, setEditForm] = useState({
    nome: '',
    cognome: '',
    data_servizio: '',
  });

  useEffect(() => {
    loadNurses();
  }, []);

  useEffect(() => {
    filterAndSortNurses();
  }, [nurses, searchTerm, sortConfig]);

  const loadNurses = async () => {
    try {
      const res = await getNurses();
      setNurses(res.data);
    } catch (error) {
      console.error('Errore nel caricamento infermieri:', error);
      toast.error('Errore nel caricamento degli infermieri');
    }
  };

  const filterAndSortNurses = () => {
    let filtered = [...nurses];

    if (searchTerm) {
      filtered = filtered.filter((nurse) =>
        `${nurse.nome} ${nurse.cognome}`.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    filtered.sort((a, b) => {
      const aValue = a[sortConfig.key]?.toString().toLowerCase() || '';
      const bValue = b[sortConfig.key]?.toString().toLowerCase() || '';

      if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });

    setFilteredNurses(filtered);
  };

  const handleSort = (key) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc',
    }));
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    if (!createForm.nome.trim() || !createForm.cognome.trim()) {
      toast.error('Nome e cognome sono obbligatori');
      return;
    }
    setLoading(true);
    try {
      await createNurse(createForm);
      setCreateForm({ nome: '', cognome: '', data_servizio: '' });
      setCreateDialogOpen(false);
      loadNurses();
      toast.success('Infermiere aggiunto con successo!');
    } catch (error) {
      console.error('Errore nella creazione:', error);
      toast.error("Errore nell'aggiunta dell'infermiere");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteClick = (nurse) => {
    setDeleteDialog({ open: true, nurse });
  };

  const handleDeleteConfirm = async () => {
    try {
      await deleteNurse(deleteDialog.nurse.id);
      loadNurses();
      toast.success('Infermiere eliminato', {
        description: `${deleteDialog.nurse.nome} ${deleteDialog.nurse.cognome} è stato rimosso`,
      });
    } catch (error) {
      console.error('Errore nella cancellazione:', error);
      toast.error("Errore nell'eliminazione dell'infermiere");
    } finally {
      setDeleteDialog({ open: false, nurse: null });
    }
  };

  // const handleExport = () => {
  //   exportToCSV(filteredNurses, 'infermieri.csv');
  //   toast.success('Export completato', {
  //     description: 'Il file CSV è stato scaricato',
  //   });
  // };

  const handleEditClick = (nurse) => {
    setEditForm({
      nome: nurse.nome,
      cognome: nurse.cognome,
      data_servizio: nurse.data_servizio || '',
    });
    setEditDialog({ open: true, nurse });
  };

  const handleEditConfirm = async () => {
    if (!editForm.nome.trim() || !editForm.cognome.trim()) {
      toast.error('Nome e cognome sono obbligatori');
      return;
    }
    try {
      await updateNurse(editDialog.nurse.id, editForm);
      loadNurses();
      toast.success('Infermiere aggiornato', {
        description: `${editForm.nome} ${editForm.cognome} è stato modificato con successo`,
      });
      setEditDialog({ open: false, nurse: null });
    } catch (error) {
      console.error('Errore nella modifica:', error);
      toast.error("Errore nella modifica dell'infermiere");
    }
  };

  if (loading && nurses.length === 0) {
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
      {/* Header pagina */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <Users className="h-8 w-8 text-primary" />
          <h1 className="text-3xl font-bold">Gestione Infermieri</h1>
        </div>
        <Button onClick={() => setCreateDialogOpen(true)} className="gap-2 text-white bg-cyan-600 hover:bg-cyan-700">
          <UserPlus className="h-4 w-4" />
          Nuovo Infermiere
        </Button>
      </div>

      {/* Barra di ricerca e azioni */}
      <Card className="mb-6 shadow-sm">
        <CardHeader>
          <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              Elenco Infermieri
            </CardTitle>
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Cerca per nome o cognome..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 w-64 max-w-xs"
                />
              </div>
              {searchTerm && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSearchTerm('')}
                >
                  Cancella
                </Button>
              )}
              <span className="text-sm text-muted-foreground bg-secondary px-3 py-1 rounded-full">
                {filteredNurses.length} di {nurses.length}
              </span>
              {/* <Button
                onClick={handleExport}
                variant="outline"
                disabled={filteredNurses.length === 0}
                className="gap-2"
              >
                <Download className="h-4 w-4" />
                Export CSV
              </Button> */}
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <div className="rounded-md border">
            {filteredNurses.length === 0 ? (
              <div className="p-12 text-center">
                {searchTerm ? (
                  <>
                    <Search className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
                    <p className="text-muted-foreground text-lg">
                      Nessun risultato trovato
                    </p>
                    <p className="text-muted-foreground text-sm mt-2">
                      Prova con termini di ricerca diversi
                    </p>
                  </>
                ) : (
                  <>
                    <Users className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
                    <p className="text-muted-foreground text-lg">
                      Nessun infermiere registrato
                    </p>
                    <p className="text-muted-foreground text-sm mt-2">
                      Aggiungi il primo infermiere tramite il pulsante in alto a destra.
                    </p>
                  </>
                )}
              </div>
            ) : (
              
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[40%]">
                      <button
                        type="button"
                        onClick={() => handleSort('cognome')}
                        className="flex items-center gap-1 hover:text-foreground transition-colors"
                      >
                        Nome Completo
                        <ArrowUpDown className="h-4 w-4" />
                      </button>
                    </TableHead>
                    <TableHead className="w-[25%]">
                      <button
                        type="button"
                        onClick={() => handleSort('data_servizio')}
                        className="flex items-center gap-1 hover:text-foreground transition-colors"
                      >
                        In Servizio dal
                        <ArrowUpDown className="h-4 w-4" />
                      </button>
                    </TableHead>
                    <TableHead className="w-[20%]">
                      <button
                        type="button"
                        onClick={() => handleSort('num_courses')}
                        className="flex items-center gap-1 hover:text-foreground transition-colors"
                      >
                        Corsi Completati
                        <ArrowUpDown className="h-4 w-4" />
                      </button>
                    </TableHead>
                    <TableHead className="text-right w-[15%]">Azioni</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredNurses.map((n) => (
                    <TableRow
                      key={n.id}
                      className="hover:bg-muted/50 transition-colors cursor-pointer"
                      onClick={() => navigate(`/nurses/${n.id}`)}
                    >
                      <TableCell className="font-medium">
                        {n.nome} {n.cognome}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {n.data_servizio
                          ? new Date(n.data_servizio).toLocaleDateString('it-IT')
                          : '-'}
                      </TableCell>
                      <TableCell className="text-center">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-cyan-600 text-white">
                          {n.num_courses || 0}
                        </span>
                      </TableCell>
                      <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                        <Button
                          onClick={() => handleEditClick(n)}
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 hover:text-cyan-700 hover:bg-cyan-50"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          onClick={() => handleDeleteClick(n)}
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive hover:text-red-400 hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Dialog Nuovo Infermiere */}
      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent className="bg-white border border-gray-200 max-w-xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <UserPlus className="h-5 w-5 text-cyan-600" />
              Nuovo Infermiere
            </DialogTitle>
            <DialogDescription>
              Inserisci i dati dell&apos;infermiere.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateSubmit} className="space-y-4 py-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="create-nome">Nome *</Label>
                <Input
                  id="create-nome"
                  value={createForm.nome}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, nome: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="create-cognome">Cognome *</Label>
                <Input
                  id="create-cognome"
                  value={createForm.cognome}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, cognome: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="create-data-servizio">Data Inizio Servizio *</Label>
              <Input
                id="create-data-servizio"
                type="date"
                value={createForm.data_servizio}
                onChange={(e) =>
                  setCreateForm({
                    ...createForm,
                    data_servizio: e.target.value,
                  })
                }
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateDialogOpen(false)}
                disabled={loading}
              >
                Annulla
              </Button>
              <Button
                className = "bg-cyan-600 text-white"
                type="submit"
                disabled={
                  !createForm.nome.trim() ||
                  !createForm.cognome.trim() ||
                  !createForm.data_servizio ||
                  loading
                }
              >
                {loading ? 'Salvataggio...' : 'Crea infermiere'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* AlertDialog Eliminazione */}
      <AlertDialog
        open={deleteDialog.open}
        onOpenChange={(open) => setDeleteDialog({ open, nurse: null })}
      >
        <AlertDialogContent className="bg-white border-gray-200">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Trash2 className="h-5 w-5 text-red-600" />
              Conferma Eliminazione
            </AlertDialogTitle>
            <AlertDialogDescription>
              Sei sicuro di voler eliminare l&apos;infermiere{' '}
              <span className="font-semibold">
                {deleteDialog.nurse?.nome} {deleteDialog.nurse?.cognome}
              </span>
              ? Questa azione non può essere annullata.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>
              Annulla
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              className="bg-red-600 text-white hover:bg-red-700"
            >
              Elimina
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Dialog Modifica */}
      <Dialog
        open={editDialog.open}
        onOpenChange={(open) => setEditDialog({ open, nurse: null })}
      >
        <DialogContent className="bg-white border-gray-200 max-w-xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Edit className="h-5 w-5 text-cyan-600" />
              Modifica Infermiere
            </DialogTitle>
            <DialogDescription>
              Modifica i dati dell&apos;infermiere.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-nome">Nome *</Label>
              <Input
                id="edit-nome"
                value={editForm.nome}
                onChange={(e) =>
                  setEditForm({ ...editForm, nome: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-cognome">Cognome *</Label>
              <Input
                id="edit-cognome"
                value={editForm.cognome}
                onChange={(e) =>
                  setEditForm({ ...editForm, cognome: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-data-servizio">Data Inizio Servizio *</Label>
              <Input
                id="edit-data-servizio"
                type="date"
                value={editForm.data_servizio}
                onChange={(e) =>
                  setEditForm({
                    ...editForm,
                    data_servizio: e.target.value,
                  })
                }
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setEditDialog({ open: false, nurse: null })}
            >
              Annulla
            </Button>
            <Button onClick={handleEditConfirm} className="text-white bg-cyan-600 hover:bg-cyan-700">
              Salva Modifiche
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
