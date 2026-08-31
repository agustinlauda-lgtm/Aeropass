import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  FileText,
  Plane,
  Home,
  Ship,
  ShieldCheck,
  QrCode,
  Copy,
  Check,
  Plus,
  Download,
  KeyRound,
  PhoneCall,
  ExternalLink,
} from 'lucide-react';
import { DocumentPass } from '../types/trip';

interface DocumentsWalletViewProps {
  documents: DocumentPass[];
  onOpenAddDocument: () => void;
}

export const DocumentsWalletView: React.FC<DocumentsWalletViewProps> = ({
  documents,
  onOpenAddDocument,
}) => {
  const [selectedDoc, setSelectedDoc] = useState<DocumentPass | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyCode = (id: string, code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const getDocIcon = (type: string) => {
    switch (type) {
      case 'flight':
        return <Plane className="w-5 h-5 text-blue-400" />;
      case 'hotel':
        return <Home className="w-5 h-5 text-amber-400" />;
      case 'cruise':
        return <Ship className="w-5 h-5 text-cyan-400" />;
      case 'insurance':
        return <ShieldCheck className="w-5 h-5 text-emerald-400" />;
      default:
        return <FileText className="w-5 h-5 text-purple-400" />;
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 glass p-5 rounded-3xl border border-white/10">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-blue-400" />
            <span>Billetera de Documentos & Vouchers</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Pases de abordar, códigos QR de hoteles, reservas de crucero y pólizas de seguro 100% offline.
          </p>
        </div>

        <button
          id="btn-add-doc-trigger"
          onClick={onOpenAddDocument}
          className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-2 self-start sm:self-auto transition-all shadow-lg shadow-blue-600/25 border border-blue-400/40"
        >
          <Plus className="w-4 h-4" />
          <span>Nuevo Voucher / Pase</span>
        </button>
      </div>

      {/* Grid of Wallet Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {documents.map((doc) => (
          <div
            key={doc.id}
            id={`card-document-${doc.id}`}
            className="glass rounded-3xl p-5 border border-white/10 hover:border-white/25 transition-all shadow-xl flex flex-col justify-between"
          >
            {/* Top Row: Icon + Title + Type Badge */}
            <div>
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0 shadow-inner">
                    {getDocIcon(doc.type)}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white leading-tight">{doc.title}</h3>
                    <p className="text-xs text-slate-400 mt-0.5">{doc.subtitle}</p>
                  </div>
                </div>

                <span className="px-2.5 py-1 rounded-full text-[10px] font-mono-code uppercase font-semibold bg-white/10 text-slate-300 border border-white/15 backdrop-blur-md">
                  {doc.type}
                </span>
              </div>

              {/* Details table */}
              <div className="grid grid-cols-2 gap-2 bg-white/5 backdrop-blur-md p-3 rounded-2xl border border-white/10 my-3 text-xs">
                {doc.details.map((det, idx) => (
                  <div key={idx} className="space-y-0.5">
                    <span className="text-[9px] font-mono-code text-slate-400 block uppercase">
                      {det.label}
                    </span>
                    <span className="text-xs font-semibold text-slate-200 truncate block">
                      {det.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Bottom Bar: PNR / Conf number + Action buttons */}
            <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-mono-code text-slate-400">REF:</span>
                <button
                  onClick={() => handleCopyCode(doc.id, doc.confirmationNumber)}
                  className="text-xs font-mono-code font-bold text-blue-400 hover:text-blue-300 flex items-center gap-1 transition-colors"
                  title="Copiar código"
                >
                  <span>{doc.confirmationNumber}</span>
                  {copiedId === doc.id ? (
                    <Check className="w-3 h-3 text-emerald-400" />
                  ) : (
                    <Copy className="w-3 h-3 text-slate-400" />
                  )}
                </button>
              </div>

              <button
                onClick={() => setSelectedDoc(doc)}
                className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-medium flex items-center gap-1.5 border border-white/15 transition-all backdrop-blur-md"
              >
                <QrCode className="w-3.5 h-3.5 text-blue-400" />
                <span>Ver QR</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* QR Code Presentation Modal */}
      {selectedDoc && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="glass bg-[#0a0a14]/90 border border-white/15 rounded-3xl p-6 max-w-sm w-full text-center relative shadow-2xl">
            <h3 className="text-base font-bold text-white mb-1">{selectedDoc.title}</h3>
            <p className="text-xs text-slate-400 mb-4">{selectedDoc.subtitle}</p>

            <div className="p-4 bg-white rounded-2xl inline-block shadow-inner mb-4">
              <QRCodeSVG value={selectedDoc.qrPayload} size={180} level="M" />
            </div>

            <div className="bg-white/5 border border-white/10 p-3 rounded-2xl text-xs font-mono-code text-slate-300 space-y-1 mb-4 text-left backdrop-blur-md">
              <div className="flex justify-between">
                <span className="text-slate-400">TITULAR:</span>
                <span className="font-bold text-white">{selectedDoc.passengerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">CÓDIGO:</span>
                <span className="text-blue-400 font-bold">{selectedDoc.confirmationNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">VIGENCIA:</span>
                <span>{selectedDoc.validDates}</span>
              </div>
            </div>

            <button
              onClick={() => setSelectedDoc(null)}
              className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-medium text-xs transition-colors shadow-lg shadow-blue-600/25"
            >
              Cerrar Voucher
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
