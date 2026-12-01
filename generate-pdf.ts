import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';

function buildTechPdf(outputPath: string) {
  const doc = new PDFDocument({
    margin: 40,
    size: 'A4',
    info: {
      Title: 'Ficha Técnica de Tecnología - App Club de la Suerte',
      Author: 'Equipo de Desarrollo',
      Subject: 'Stack Tecnológico y Arquitectura de Software',
    },
  });

  const stream = fs.createWriteStream(outputPath);
  doc.pipe(stream);

  const primaryColor = '#0f172a'; // Slate 900
  const accentColor = '#d97706'; // Amber 600
  const emeraldColor = '#059669'; // Emerald 600
  const textColor = '#334155'; // Slate 700
  const lightBg = '#f8fafc'; // Slate 50

  // Header Banner
  doc.rect(0, 0, doc.page.width, 100).fill(primaryColor);

  doc
    .fillColor('#ffffff')
    .fontSize(22)
    .font('Helvetica-Bold')
    .text('CLUB DE LA SUERTE FRANK RAMOS', 40, 25);

  doc
    .fillColor('#fbbf24')
    .fontSize(12)
    .font('Helvetica-Bold')
    .text('DOCUMENTO TÉCNICO: ARQUITECTURA Y STACK DE TECNOLOGÍA', 40, 58);

  doc
    .fillColor('#94a3b8')
    .fontSize(9)
    .font('Helvetica')
    .text(`Generado el: ${new Date().toLocaleDateString('es-ES')} | Plataforma Web Oficial`, 40, 78);

  doc.y = 120;

  // Function to add a styled section
  const addSection = (title: string, items: { name: string; version: string; desc: string }[]) => {
    if (doc.y > 680) doc.addPage();

    doc
      .rect(40, doc.y, doc.page.width - 80, 24)
      .fill(lightBg);

    doc
      .fillColor(accentColor)
      .fontSize(12)
      .font('Helvetica-Bold')
      .text(title.toUpperCase(), 50, doc.y - 18);

    doc.y += 12;

    items.forEach((item) => {
      if (doc.y > 720) doc.addPage();

      doc
        .fillColor(primaryColor)
        .fontSize(10)
        .font('Helvetica-Bold')
        .text(`• ${item.name} `, 55, doc.y, { continued: true })
        .fillColor(emeraldColor)
        .fontSize(9)
        .text(`(${item.version})`, { continued: false });

      doc
        .fillColor(textColor)
        .fontSize(9)
        .font('Helvetica')
        .text(item.desc, 68, doc.y + 2, {
          width: doc.page.width - 120,
          align: 'justify',
        });

      doc.y += 6;
    });

    doc.y += 10;
  };

  // Section 1: Core Frameworks & Runtime
  addSection('1. Arquitectura Base y Frameworks Principales', [
    {
      name: 'React 19',
      version: '^19.0.1',
      desc: 'Librería principal para la construcción de interfaces de usuario interactivas en arquitectura SPA. Utiliza Hooks modernos, renderizado reactivo eficiente y división modular de componentes.',
    },
    {
      name: 'Vite 6',
      version: '^6.2.3',
      desc: 'Herramienta de compilación y empaquetado de última generación basado en ESM nativo. Proporciona recarga rápida de módulos en desarrollo y optimización de assets de producción.',
    },
    {
      name: 'TypeScript',
      version: '~5.8.2',
      desc: 'Lenguaje de programación tipado estáticamente que garantiza la robustez del código, autocompletado avanzado, prevención de errores en tiempo de compilación y modelos de datos tipados.',
    },
    {
      name: 'Node.js + Express',
      version: '^4.21.2',
      desc: 'Servidor backend en Node.js corriendo express para APIs RESTful, endpoints de inteligencia artificial con Gemini, webhook proxy de WhatsApp y generación de documentos PDF.',
    },
  ]);

  // Section 2: Estilos, UI y Componentes Visuales
  addSection('2. Diseño, Estilos y UI System', [
    {
      name: 'Tailwind CSS v4',
      version: '^4.1.14',
      desc: 'Framework CSS de utilidad directa integrado vía @tailwindcss/vite. Proporciona soporte completo para modo oscuro/claro, diseño responsive adaptable a pantallas móviles y componentes estilizados.',
    },
    {
      name: 'Lucide React Icons',
      version: '^0.546.0',
      desc: 'Librería completa de iconos vectoriales optimizados en SVG para tableros de apuestas, menú de navegación, botones de acción y estado de tickets.',
    },
    {
      name: 'Framer Motion (Motion)',
      version: '^12.23.24',
      desc: 'Motor de animación para transiciones fluidas en modales, desplegables, alertas y estados interactivos de la plataforma.',
    },
    {
      name: 'Canvas Confetti',
      version: '^1.9.4',
      desc: 'Efectos visuales interactivos de celebración para notificación de ganadores y boletos premiados.',
    },
  ]);

  // Section 3: Inteligencia Artificial y Análisis
  addSection('3. Inteligencia Artificial y Métricas', [
    {
      name: 'Google GenAI SDK (@google/genai)',
      version: '^2.4.0',
      desc: 'Integración oficial con modelos Gemini AI (Gemini 2.5 Flash) para la generación automática de anuncios formales de WhatsApp y soporte interactivo.',
    },
    {
      name: 'Recharts',
      version: '^3.10.1',
      desc: 'Librería de gráficos analíticos interactivos para visualizar volumen de apuestas, distribución por lotería, métricas financieras y ganancias de la banca.',
    },
  ]);

  // Section 4: Módulos Especializados
  addSection('4. Módulos Especializados del Sistema', [
    {
      name: 'Módulo Polla Millonaria & Taquilla Loterías',
      version: 'Módulo Oficial',
      desc: 'Sistemas autoritativos con validación de horarios matutino/vespertino, reglas de orden estrictamente ascendente, generador de tickets térmicos con códigos QR y de seguridad.',
    },
    {
      name: 'Agente Automático WhatsApp Center',
      version: 'API Proxy RESTful',
      desc: 'Simulador y parser automático de mensajes entrantes de WhatsApp ("apuesta polla"), con respuesta automatizada en tiempo real, validación de montos e inspección de reglas.',
    },
    {
      name: 'Generador de PDF Server-Side',
      version: 'PDFKit ^0.16.0',
      desc: 'Motor dinámico para la emisión y descarga inmediata de informes técnicos y documentación del sistema en PDF.',
    },
  ]);

  // Footer on all pages
  const range = doc.bufferedPageRange();
  for (let i = range.start; i < range.start + range.count; i++) {
    doc.switchToPage(i);
    doc
      .rect(40, doc.page.height - 35, doc.page.width - 80, 0.5)
      .fill('#cbd5e1');

    doc
      .fillColor('#64748b')
      .fontSize(8)
      .font('Helvetica')
      .text('Club de la Suerte Frank Ramos - Documento Oficial de Arquitectura', 40, doc.page.height - 25);

    doc
      .fillColor('#64748b')
      .fontSize(8)
      .font('Helvetica-Bold')
      .text(`Página ${i + 1} de ${range.count}`, doc.page.width - 100, doc.page.height - 25, {
        align: 'right',
      });
  }

  doc.end();
}

const publicDir = path.join(process.cwd(), 'public');
if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true });
}

const pdfPath = path.join(publicDir, 'tecnologia_desarrollo_app.pdf');
buildTechPdf(pdfPath);
console.log('PDF generated successfully at:', pdfPath);
