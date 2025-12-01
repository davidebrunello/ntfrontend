import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export const generateYearReportPDF = (year, stats, participations) => {
  const doc = new jsPDF();
  
  const colors = {
    primary: [6, 182, 212],
    success: [34, 197, 94],
    text: [15, 23, 42],
    textLight: [100, 116, 139],
  };
  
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
    doc.addImage('/assets/logo.png', 'PNG', 15, 10, 30, 30);
  } catch (error) {
    doc.setFillColor(...colors.primary);
    doc.circle(30, 25, 12, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text('NT', 25, 28);
  }
  
  // Header
  doc.setFillColor(...colors.primary);
  doc.rect(50, 10, 145, 30, 'F');
  
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(22);
  doc.setFont('helvetica', 'bold');
  doc.text(`Report Formazione ${year}`, 55, 22);
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  const currentDate = new Date().toLocaleDateString('it-IT', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  });
  doc.text(`Generato il ${currentDate}`, 55, 32);
  
  let yPosition = 50;
  
  // Box statistiche
  const statsData = [
    { label: 'Corsi Unici', value: stats.year_unique_courses },
    { label: 'Partecipazioni', value: stats.year_participations }
  ];
  
  const boxWidth = 88;
  const boxHeight = 18;
  const boxSpacing = 4;
  const startX = 15;
  
  statsData.forEach((stat, index) => {
    const x = startX + (boxWidth + boxSpacing) * index;
    
    doc.setFillColor(...colors.primary);
    doc.roundedRect(x, yPosition, boxWidth, boxHeight, 2, 2, 'F');
    
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(stat.label, x + boxWidth / 2, yPosition + 7, { align: 'center' });
    
    doc.setFontSize(20);
    doc.setFont('helvetica', 'bold');
    doc.text(String(stat.value), x + boxWidth / 2, yPosition + 15, { align: 'center' });
  });
  
  yPosition += boxHeight + 12;
  
  // Reset colore
  doc.setTextColor(...colors.text);
  
  // Tabella partecipazioni
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...colors.primary);
  doc.text(`Dettaglio Partecipazioni ${year}`, 15, yPosition);
  yPosition += 8;
  
  // Raggruppa per corso con dettagli
  // Raggruppa per corso con dettagli
const courseMap = new Map();
    participations.forEach(p => {
    if (!courseMap.has(p.course_id)) {
        courseMap.set(p.course_id, {
        title: p.course_title || 'Corso senza titolo',
        participations: []
        });
    }
    courseMap.get(p.course_id).participations.push({
        nurse_nome: p.nurse_nome || '',
        nurse_cognome: p.nurse_cognome || '',
        data: p.data_partecipazione
    });
});

// Prepara i dati per la tabella
  const tableData = [];
    Array.from(courseMap.values())
    .sort((a, b) => b.participations.length - a.participations.length)
    .forEach(course => {
        course.participations
        .sort((a, b) => new Date(b.data) - new Date(a.data))
        .forEach((part, idx) => {
            const fullName = `${part.nurse_nome} ${part.nurse_cognome}`.trim();
            tableData.push([
            idx === 0 ? cleanText(course.title) : '',
            cleanText(fullName || 'N/D'),
            part.data ? new Date(part.data).toLocaleDateString('it-IT') : '-'
            ]);
        });
  });
  
  autoTable(doc, {
    startY: yPosition,
    head: [['Corso', 'Partecipante', 'Data']],
    body: tableData,
    theme: 'grid',
    headStyles: { 
      fillColor: colors.primary,
      textColor: [255, 255, 255],
      fontSize: 10,
      fontStyle: 'bold'
    },
    bodyStyles: {
      textColor: colors.text,
      fontSize: 9
    },
    alternateRowStyles: {
      fillColor: [240, 249, 255]
    },
    margin: { left: 15, right: 15 },
    columnStyles: {
      0: { cellWidth: 80, fontStyle: 'bold' },
      1: { cellWidth: 60 },
      2: { cellWidth: 35, halign: 'center' }
    }
  });
  
  // Footer
  const pageCount = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setDrawColor(...colors.textLight);
    doc.setLineWidth(0.5);
    doc.line(15, doc.internal.pageSize.height - 15, 195, doc.internal.pageSize.height - 15);
    
    doc.setFontSize(8);
    doc.setTextColor(...colors.textLight);
    doc.text(
      `Report anno ${year} - Generato il ${currentDate}`,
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
  
  doc.save(`Report_Anno_${year}.pdf`);
};
