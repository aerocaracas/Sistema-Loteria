import { jsPDF } from 'jspdf';

export function generateAndDownloadTechPdf() {
  const doc = new jsPDF({
    orientation: 'p',
    unit: 'mm',
    format: 'a4',
  });

  const primaryColor = [15, 23, 42]; // Slate 900
  const accentColor = [217, 119, 6]; // Amber 600
  const emeraldColor = [5, 150, 105]; // Emerald 600
  const textColor = [51, 65, 85]; // Slate 700
  const lightBg = [248, 250, 252]; // Slate 50

  // Top Header Banner
  doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.rect(0, 0, 210, 35, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('CLUB DE LA SUERTE FRANK RAMOS', 14, 15);

  doc.setTextColor(251, 191, 36);
  doc.setFontSize(10);
  doc.text('FICHA TÉCNICA: ARQUITECTURA Y TECNOLOGÍAS UTILIZADAS', 14, 23);

  doc.setTextColor(148, 163, 184);
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(`Fecha de emisión: ${new Date().toLocaleDateString('es-ES')} | Plataforma Web Oficial`, 14, 29);

  let currentY = 43;

  const addSectionTitle = (title: string) => {
    if (currentY > 260) {
      doc.addPage();
      currentY = 20;
    }

    doc.setFillColor(lightBg[0], lightBg[1], lightBg[2]);
    doc.rect(14, currentY, 182, 8, 'F');

    doc.setLineWidth(0.5);
    doc.setDrawColor(226, 232, 240);
    doc.rect(14, currentY, 182, 8, 'S');

    doc.setTextColor(accentColor[0], accentColor[1], accentColor[2]);
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(10);
    doc.text(title.toUpperCase(), 18, currentY + 5.5);

    currentY += 12;
  };

  const addTechItem = (name: string, version: string, desc: string) => {
    if (currentY > 265) {
      doc.addPage();
      currentY = 20;
    }

    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text(`• ${name}`, 18, currentY);

    const nameWidth = doc.getTextWidth(`• ${name} `);
    doc.setTextColor(emeraldColor[0], emeraldColor[1], emeraldColor[2]);
    doc.setFontSize(8.5);
    doc.text(`(${version})`, 18 + nameWidth, currentY);

    currentY += 4.5;

    doc.setTextColor(textColor[0], textColor[1], textColor[2]);
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(8.5);

    const splitText = doc.splitTextToSize(desc, 172);
    doc.text(splitText, 22, currentY);

    currentY += splitText.length * 4 + 4;
  };

  // Section 1
  addSectionTitle('1. Arquitectura Base y Frameworks Principales');
  addTechItem(
    'React 19',
    '^19.0.1',
    'Librería principal para la interfaz de usuario en arquitectura SPA. Manejo eficiente de estado reactivo mediante Hooks, modularidad de componentes y renderizado dinámico.'
  );
  addTechItem(
    'Vite 6',
    '^6.2.3',
    'Bundler e impulsor de desarrollo basado en ESM nativo. Garantiza tiempos de recarga ultra rápidos y empaquetado optimizado para producción.'
  );
  addTechItem(
    'TypeScript 5.8',
    '~5.8.2',
    'Lenguaje con tipado estático riguroso para la prevención de errores en compilación, autocompletado y validación de estructuras de datos (boletos, sorteos, usuarios).'
  );
  addTechItem(
    'Node.js + Express',
    '^4.21.2',
    'Servidor backend para rutas API RESTful, webhook receptor de WhatsApp, generación de comprobantes y proxy para modelos de Inteligencia Artificial.'
  );

  // Section 2
  addSectionTitle('2. Estilos, UI System y Animaciones');
  addTechItem(
    'Tailwind CSS v4',
    '^4.1.14',
    'Framework CSS utilitario configurado con tema global adaptativo. Soporta modo oscuro/claro, diseño responsive para dispositivos móviles y tarjetas de apuestas.'
  );
  addTechItem(
    'Lucide React Icons',
    '^0.546.0',
    'Colección de iconos vectoriales optimizados en SVG para navegación, controles de taquilla, botones de acción y distintivos de seguridad.'
  );
  addTechItem(
    'Motion / Framer Motion',
    '^12.23.24',
    'Motor de animación para transiciones fluidas en modales, acordeones de menú, notificaciones emergentes y alertas.'
  );
  addTechItem(
    'Canvas Confetti',
    '^1.9.4',
    'Efectos visuales interactivos de celebración al consultar y confirmar boletos ganadores.'
  );

  // Section 3
  addSectionTitle('3. Inteligencia Artificial y Gráficos Analíticos');
  addTechItem(
    'Google GenAI SDK (@google/genai)',
    '^2.4.0',
    'SDK oficial para comunicación con modelos Gemini (Gemini 2.5 Flash), utilizado en la generación automática de anuncios formales de ganadores para WhatsApp.'
  );
  addTechItem(
    'Recharts',
    '^3.10.1',
    'Visualización de datos financieros e indicadores de taquilla, volumen de apuestas, distribución por lotería y rentabilidad de banca.'
  );

  // Section 4
  addSectionTitle('4. Módulos Especializados del Sistema');
  addTechItem(
    'Módulo Oficial Polla Millonaria & Loterías',
    'Módulo Avanzado',
    'Lógica autoritativa con validación estricta de orden ascendente en animalitos, límites de horario matutino/vespertino y comprobantes térmicos con códigos QR.'
  );
  addTechItem(
    'Agente Receptor de WhatsApp Center',
    'API RESTful + Webhook',
    'Parser y validador de sintaxis de apuestas entrantes por WhatsApp ("apuesta polla"), con respuesta automática e inspección de reglas.'
  );
  addTechItem(
    'Generador de PDF Server / Client',
    'jsPDF ^4.0 + PDFKit',
    'Generación directa y descarga instantánea de fichas técnicas e informes en formato PDF.'
  );

  // Page Numbers
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setDrawColor(203, 213, 225);
    doc.line(14, 282, 196, 282);

    doc.setTextColor(100, 116, 139);
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(8);
    doc.text('Polla Flor de Margarita - Documento Oficial de Arquitectura Tecnológica', 14, 287);
    doc.text(`Página ${i} de ${pageCount}`, 196, 287, { align: 'right' });
  }

  // Trigger Instant Client Download
  doc.save('tecnologia_desarrollo_app_Flor_de_Margarita.pdf');
}
