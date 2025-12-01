import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export const generateNursePDF = (nurse, allCourses, participations, missingObligatoryCourses) => {
  const doc = new jsPDF();
  
  // Palette colori (come nella web app)
  const colors = {
    primary: [6, 182, 212], // cyan-500
    success: [34, 197, 94], // green-500
    warning: [251, 146, 60], // orange-400
    danger: [239, 68, 68], // red-500
    text: [15, 23, 42], // slate-900
    textLight: [100, 116, 139], // slate-500
    bgLight: [241, 245, 249], // slate-100
  };
  
  const getLatestParticipations = (participations) => {
    const courseMap = new Map();
    
    participations.forEach(p => {
        const courseId = p.id;
        if (!courseMap.has(courseId)) {
        courseMap.set(courseId, []);
        }
        courseMap.get(courseId).push(p);
    });
    
    // Per ogni corso, prendi solo la partecipazione più recente
    return Array.from(courseMap.values()).map(partList => 
        partList.sort((a, b) => 
        new Date(b.data_partecipazione) - new Date(a.data_partecipazione)
        )[0]
    );
    };

    const isExpired = (participation, courseId) => {
        const course = allCourses.find(c => c.id === courseId);
        if (!course || course.scadenza === 'mai') return false;
        
        const yearsMap = { '2 anni': 2, '4 anni': 4, '5 anni': 5 };
        const years = yearsMap[course.scadenza];
        
        if (!years) return false;
        
        // Trova l'ultima partecipazione per questo corso
        const courseParticipations = participations.filter(p => p.id === courseId);
        if (courseParticipations.length === 0) return false;
        
        const latestPart = courseParticipations.sort((a, b) => 
            new Date(b.data_partecipazione) - new Date(a.data_partecipazione)
        )[0];
        
        const partDate = new Date(latestPart.data_partecipazione);
        const expiryDate = new Date(partDate);
        expiryDate.setFullYear(expiryDate.getFullYear() + years);
        
        return new Date() > expiryDate;
    };
  
  const getExpiryDate = (participation, courseId) => {
    const course = allCourses.find(c => c.id === courseId);
    if (!course || course.scadenza === 'mai') return null;
    
    const yearsMap = { '2 anni': 2, '4 anni': 4, '5 anni': 5 };
    const years = yearsMap[course.scadenza];
    if (!years) return null;
    
    const partDate = new Date(participation.data_partecipazione);
    const expiryDate = new Date(partDate);
    expiryDate.setFullYear(expiryDate.getFullYear() + years);
    
    return expiryDate;
  };
  
  // Testo pulito senza caratteri strani
  const cleanText = (text) => {
    if (!text) return '';
    return text
      .replace(/'/g, "'")
      .replace(/"/g, '"')
      .replace(/"/g, '"')
      .replace(/–/g, '-')
      .replace(/—/g, '-')
      .replace(/&/g, 'e');
  };
  
  // Logo
  try {
    doc.addImage('/public/assets/logo.png', 'PNG', 15, 10, 30, 30);
  } catch (error) {
    // Disegna un cerchio al posto del logo se non trovato
    doc.setFillColor(...colors.primary);
    doc.circle(30, 25, 12, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text('NT', 25, 28);
  }
  
  // Header con sfondo colorato
  doc.setFillColor(...colors.primary);
  doc.rect(50, 10, 145, 30, 'F');
  
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(22);
  doc.setFont('helvetica', 'bold');
  doc.text('Report Formazione', 55, 22);
  
  doc.setFontSize(14);
  doc.setFont('helvetica', 'normal');
  doc.text(cleanText(`${nurse.nome} ${nurse.cognome}`), 55, 30);
  
  doc.setFontSize(9);
  const currentDate = new Date().toLocaleDateString('it-IT', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  });
  
  // Aggiungi la data di servizio
    if (nurse.data_servizio) {
    const dataServizio = new Date(nurse.data_servizio).toLocaleDateString('it-IT', {
        day: '2-digit',
        month: 'long',
        year: 'numeric'
    });
    doc.text(`In servizio dal: ${dataServizio}`, 55, 36);
    } else {
    doc.text(`Generato il: ${currentDate}`, 55, 36);
    }
  
  let yPosition = 50;
  
  // Box statistiche
  const latestParticipations = getLatestParticipations(participations);  
  const validParticipations = latestParticipations.filter(p => !isExpired(p, p.id));
  const expiredParticipations = latestParticipations.filter(p => isExpired(p, p.id));
  
  const stats = [
    { label: 'Totale Corsi', value: participations.length, color: colors.primary },
    { label: 'Corsi Validi', value: validParticipations.length, color: colors.success },
    { label: 'Scaduti', value: expiredParticipations.length, color: colors.warning },
    { label: 'Mancanti', value: missingObligatoryCourses.length, color: colors.danger }
  ];
  
  const boxWidth = 43;
  const boxHeight = 18;
  const boxSpacing = 2.5;
  const startX = 15;
  
  stats.forEach((stat, index) => {
    const x = startX + (boxWidth + boxSpacing) * index;
    
    // Box colorato
    doc.setFillColor(...stat.color);
    doc.roundedRect(x, yPosition, boxWidth, boxHeight, 2, 2, 'F');
    
    // Testo bianco
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(stat.label, x + boxWidth / 2, yPosition + 7, { align: 'center' });
    
    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    doc.text(String(stat.value), x + boxWidth / 2, yPosition + 14, { align: 'center' });
  });
  
  yPosition += boxHeight + 12;
  
  // Reset colore testo
  doc.setTextColor(...colors.text);
  
  // Sezione: Corsi Obbligatori Mancanti
  if (missingObligatoryCourses.length > 0) {
    // Header sezione
    doc.setFillColor(...colors.danger);
    doc.rect(15, yPosition, 180, 8, 'F');
    
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text(`Corsi Obbligatori Non Svolti (${missingObligatoryCourses.length})`, 18, yPosition + 5.5);
    
    yPosition += 10;
    
    const missingData = missingObligatoryCourses.map(c => [
      cleanText(c.titolo),
      c.tipo_corso === 'interno' ? 'Interno' : 'Esterno',
      c.scadenza
    ]);
    
    autoTable(doc, {
      startY: yPosition,
      head: [['Corso', 'Tipo', 'Scadenza']],
      body: missingData,
      theme: 'grid',
      headStyles: { 
        fillColor: colors.danger,
        textColor: [255, 255, 255],
        fontSize: 10,
        fontStyle: 'bold',
        halign: 'left'
      },
      bodyStyles: {
        textColor: colors.text,
        fontSize: 9
      },
      alternateRowStyles: {
        fillColor: [254, 242, 242] // red-50
      },
      margin: { left: 15, right: 15 },
      tableLineColor: colors.danger,
      tableLineWidth: 0.1
    });
    
    yPosition = doc.lastAutoTable.finalY + 8;
  }
  
  // Sezione: Corsi Scaduti
  if (expiredParticipations.length > 0) {
    if (yPosition > 230) {
      doc.addPage();
      yPosition = 20;
    }
    
    // Header sezione
    doc.setFillColor(...colors.warning);
    doc.rect(15, yPosition, 180, 8, 'F');
    
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text(`Certificazioni Scadute (${expiredParticipations.length})`, 18, yPosition + 5.5);
    
    yPosition += 10;
    
    const expiredData = expiredParticipations.map(p => {
      const course = allCourses.find(c => c.id === p.id);
      const partDate = new Date(p.data_partecipazione).toLocaleDateString('it-IT');
      const expiryDate = getExpiryDate(p, p.id);
      const expiryText = expiryDate ? expiryDate.toLocaleDateString('it-IT') : '-';
      
      return [
        cleanText(course ? course.titolo : p.titolo),
        course ? (course.tipo_corso === 'interno' ? 'Interno' : 'Esterno') : '-',
        partDate,
        expiryText
      ];
    });
    
    autoTable(doc, {
      startY: yPosition,
      head: [['Corso', 'Tipo', 'Data Svolgimento', 'Scaduto il']],
      body: expiredData,
      theme: 'grid',
      headStyles: { 
        fillColor: colors.warning,
        textColor: [255, 255, 255],
        fontSize: 10,
        fontStyle: 'bold',
        halign: 'left'
      },
      bodyStyles: {
        textColor: colors.text,
        fontSize: 9
      },
      alternateRowStyles: {
        fillColor: [255, 247, 237] // orange-50
      },
      margin: { left: 15, right: 15 },
      tableLineColor: colors.warning,
      tableLineWidth: 0.1
    });
    
    yPosition = doc.lastAutoTable.finalY + 8;
  }
  
  // Sezione: Corsi Completati Validi
  if (validParticipations.length > 0) {
    if (yPosition > 230) {
      doc.addPage();
      yPosition = 20;
    }
    
    // Header sezione
    doc.setFillColor(...colors.success);
    doc.rect(15, yPosition, 180, 8, 'F');
    
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text(`Corsi Completati e Validi (${validParticipations.length})`, 18, yPosition + 5.5);
    
    yPosition += 10;
    
    const validData = validParticipations.map(p => {
      const course = allCourses.find(c => c.id === p.id);
      const partDate = new Date(p.data_partecipazione).toLocaleDateString('it-IT');
      
      let expiryText = 'Senza scadenza';
      const expiryDate = getExpiryDate(p, p.id);
      if (expiryDate) {
        expiryText = expiryDate.toLocaleDateString('it-IT');
      }
      
      let editionText = '-';
      if (p.edition_data_inizio) {
        editionText = new Date(p.edition_data_inizio).toLocaleDateString('it-IT');
        if (p.edition_data_fine) {
          editionText += ' - ' + new Date(p.edition_data_fine).toLocaleDateString('it-IT');
        }
      }
      
      return [
        cleanText(course ? course.titolo : p.titolo),
        course ? (course.tipo_corso === 'interno' ? 'Interno' : 'Esterno') : '-',
        partDate,
        editionText,
        expiryText
      ];
    });
    
    autoTable(doc, {
      startY: yPosition,
      head: [['Corso', 'Tipo', 'Completato il', 'Edizione', 'Valido fino al']],
      body: validData,
      theme: 'grid',
      headStyles: { 
        fillColor: colors.success,
        textColor: [255, 255, 255],
        fontSize: 9,
        fontStyle: 'bold',
        halign: 'left'
      },
      bodyStyles: {
        textColor: colors.text,
        fontSize: 8
      },
      alternateRowStyles: {
        fillColor: [240, 253, 244] // green-50
      },
      margin: { left: 15, right: 15 },
      tableLineColor: colors.success,
      tableLineWidth: 0.1,
      columnStyles: {
        0: { cellWidth: 50 },
        1: { cellWidth: 22 },
        2: { cellWidth: 28 },
        3: { cellWidth: 35 },
        4: { cellWidth: 30 }
      }
    });
    
    yPosition = doc.lastAutoTable.finalY + 8;
  }
  
  // Footer professionale
  const pageCount = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    
    // Linea footer
    doc.setDrawColor(...colors.textLight);
    doc.setLineWidth(0.5);
    doc.line(15, doc.internal.pageSize.height - 15, 195, doc.internal.pageSize.height - 15);
    
    // Testo footer
    doc.setFontSize(8);
    doc.setTextColor(...colors.textLight);
    doc.setFont('helvetica', 'normal');
    
    doc.text(
      `Report generato il ${currentDate}`,
      15,
      doc.internal.pageSize.height - 10
    );
    
    doc.text(
      `Pagina ${i} di ${pageCount}`,
      doc.internal.pageSize.width - 15,
      doc.internal.pageSize.height - 10,
      { align: 'right' }
    );
  }
  
  // Salva il PDF
  const fileName = `Report_${cleanText(nurse.cognome)}_${cleanText(nurse.nome)}_${new Date().toISOString().split('T')[0]}.pdf`;
  doc.save(fileName);
};
