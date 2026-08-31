import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Mail,
  Bell,
  CheckCircle2,
  Clock,
  AlertCircle,
  Send,
  Plane,
  Train,
  X,
  UserCheck,
  LogOut,
  RefreshCw,
  Sparkles,
  ShieldCheck,
  Calendar,
  ExternalLink,
  Plus,
  Trash2,
  Check,
} from 'lucide-react';
import { Flight, TrainJourney } from '../types/trip';
import {
  GmailReminderService,
  ReminderItem,
  ReminderLog,
  ReminderSettings,
  DEFAULT_RECIPIENTS,
} from '../services/gmailReminderService';
import { User } from 'firebase/auth';

interface TravelEmailRemindersModalProps {
  isOpen: boolean;
  onClose: () => void;
  flights: Flight[];
  trains: TrainJourney[];
}

export const TravelEmailRemindersModal: React.FC<TravelEmailRemindersModalProps> = ({
  isOpen,
  onClose,
  flights,
  trains,
}) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [hasToken, setHasToken] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [settings, setSettings] = useState<ReminderSettings>(() => GmailReminderService.getSettings());
  const [logs, setLogs] = useState<ReminderLog[]>(() => GmailReminderService.getLogs());
  const [scheduledItems, setScheduledItems] = useState<ReminderItem[]>([]);
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);
  const [newEmailInput, setNewEmailInput] = useState('');
  const [confirmSendDialog, setConfirmSendDialog] = useState<{
    isOpen: boolean;
    tripTitle: string;
    tripId: string;
    tripType: 'flight' | 'train';
  } | null>(null);

  // Sync scheduled items whenever modal opens or flights/trains/logs change
  useEffect(() => {
    if (isOpen) {
      refreshData();
    }
  }, [isOpen, flights, trains, hasToken]);

  // Auth listener
  useEffect(() => {
    const unsubscribe = GmailReminderService.initAuth(
      (user, token) => {
        setCurrentUser(user);
        setHasToken(!!token);
      },
      () => {
        setCurrentUser(GmailReminderService.getCurrentUser());
        setHasToken(false);
      }
    );
    return () => unsubscribe();
  }, []);

  const refreshData = () => {
    const currentSettings = GmailReminderService.getSettings();
    setSettings(currentSettings);
    setLogs(GmailReminderService.getLogs());
    const items = GmailReminderService.getScheduledReminders(flights, trains);
    setScheduledItems(items);
  };

  const handleSignIn = async () => {
    setIsSigningIn(true);
    setFeedbackMsg(null);
    try {
      const res = await GmailReminderService.signIn();
      if (res) {
        setCurrentUser(res.user);
        setHasToken(true);
        setFeedbackMsg({
          type: 'success',
          text: `Conectado exitosamente como ${res.user.email}. Permisos de Gmail activados.`,
        });
        refreshData();
      }
    } catch (err: any) {
      setFeedbackMsg({
        type: 'error',
        text: err.message || 'No se pudo completar el inicio de sesión con Google.',
      });
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await GmailReminderService.signOut();
    setCurrentUser(null);
    setHasToken(false);
    refreshData();
    setFeedbackMsg({ type: 'info', text: 'Sesión de Google cerrada.' });
  };

  const handleToggleAutoReminders = () => {
    const updated = {
      ...settings,
      autoRemindersEnabled: !settings.autoRemindersEnabled,
    };
    setSettings(updated);
    GmailReminderService.saveSettings(updated);
    setFeedbackMsg({
      type: 'success',
      text: updated.autoRemindersEnabled
        ? '✅ Recordatorios automáticos 24hs ACTIVADOS para todos los viajes.'
        : '⏸️ Recordatorios automáticos pausados.',
    });
  };

  const handleAddRecipient = (e: React.FormEvent) => {
    e.preventDefault();
    const email = newEmailInput.trim().toLowerCase();
    if (!email || !email.includes('@')) return;
    if (settings.recipients.includes(email)) return;

    const updatedRecipients = [...settings.recipients, email];
    const updatedSettings = { ...settings, recipients: updatedRecipients };
    setSettings(updatedSettings);
    GmailReminderService.saveSettings(updatedSettings);
    setNewEmailInput('');
    refreshData();
  };

  const handleRemoveRecipient = (emailToRemove: string) => {
    if (settings.recipients.length <= 1) {
      setFeedbackMsg({ type: 'error', text: 'Debe haber al menos un destinatario.' });
      return;
    }
    const updatedRecipients = settings.recipients.filter((e) => e !== emailToRemove);
    const updatedSettings = { ...settings, recipients: updatedRecipients };
    setSettings(updatedSettings);
    GmailReminderService.saveSettings(updatedSettings);
    refreshData();
  };

  // Trigger confirmation modal for sending email (mandatory per Skill guidelines for mutating/sending operations)
  const requestSendConfirmation = (item: ReminderItem) => {
    if (!hasToken) {
      setFeedbackMsg({
        type: 'info',
        text: 'Primero iniciá sesión con Google para permitir el envío de correos desde Gmail.',
      });
      return;
    }
    setConfirmSendDialog({
      isOpen: true,
      tripTitle: item.title,
      tripId: item.tripId,
      tripType: item.tripType,
    });
  };

  const handleExecuteSend = async () => {
    if (!confirmSendDialog) return;
    const { tripId, tripType, tripTitle } = confirmSendDialog;
    setConfirmSendDialog(null);
    setSendingId(tripId);
    setFeedbackMsg(null);

    try {
      let result;
      if (tripType === 'flight') {
        const flight = flights.find((f) => f.id === tripId);
        if (!flight) throw new Error('Vuelo no encontrado');
        result = await GmailReminderService.sendFlightReminder(flight);
      } else {
        const train = trains.find((t) => t.id === tripId);
        if (!train) throw new Error('Tren no encontrado');
        result = await GmailReminderService.sendTrainReminder(train);
      }

      if (result.success) {
        setFeedbackMsg({
          type: 'success',
          text: `📧 Recordatorio enviado con éxito a: ${settings.recipients.join(', ')}`,
        });
      } else {
        setFeedbackMsg({
          type: 'error',
          text: `Error al enviar correo: ${result.error || 'Verifique conexión y permisos'}`,
        });
      }
      refreshData();
    } catch (err: any) {
      setFeedbackMsg({
        type: 'error',
        text: err.message || 'Error al despachar el recordatorio',
      });
    } finally {
      setSendingId(null);
    }
  };

  const formatDateTime = (d: Date) => {
    return d.toLocaleString('es-AR', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        className="w-full max-w-3xl bg-[#0b1120] border border-white/15 rounded-3xl shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col"
      >
        {/* Modal Header */}
        <div className="p-4 sm:p-6 bg-gradient-to-r from-blue-950/80 via-indigo-950/70 to-slate-900 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-600/30 border border-blue-400/40 flex items-center justify-center text-blue-400 shadow-lg">
              <Mail className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-white font-display">
                  Recordatorios 24hs por Email
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono-code font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                  Gmail API
                </span>
              </div>
              <p className="text-xs text-slate-300">
                Envío automático 24 horas antes del horario de salida de cada vuelo y tren
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-2xl bg-white/5 hover:bg-white/15 text-slate-400 hover:text-white border border-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-6 flex-1 custom-scrollbar">
          {/* Feedback Banner */}
          {feedbackMsg && (
            <div
              className={`p-3.5 rounded-2xl text-xs flex items-center gap-2.5 border ${
                feedbackMsg.type === 'success'
                  ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-200'
                  : feedbackMsg.type === 'error'
                  ? 'bg-rose-500/15 border-rose-500/30 text-rose-200'
                  : 'bg-blue-500/15 border-blue-500/30 text-blue-200'
              }`}
            >
              {feedbackMsg.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 text-amber-400" />
              )}
              <span className="flex-1 font-medium">{feedbackMsg.text}</span>
              <button
                onClick={() => setFeedbackMsg(null)}
                className="text-slate-400 hover:text-white text-xs font-bold"
              >
                ✕
              </button>
            </div>
          )}

          {/* Section 1: Google Account Connection Status */}
          <div className="p-4 rounded-2xl bg-white/5 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className={`w-3 h-3 rounded-full ${
                  hasToken ? 'bg-emerald-400 ring-4 ring-emerald-400/20' : 'bg-amber-400 ring-4 ring-amber-400/20'
                }`}
              />
              <div>
                <div className="text-xs font-bold text-white flex items-center gap-1.5">
                  <span>Cuenta Emisora de Gmail:</span>
                  {hasToken ? (
                    <span className="text-emerald-400 font-mono-code">{currentUser?.email || 'Conectado'}</span>
                  ) : (
                    <span className="text-amber-400">Sin vincular / Requiere inicio de sesión</span>
                  )}
                </div>
                <p className="text-[11px] text-slate-400">
                  {hasToken
                    ? 'Los correos se enviarán de forma autorizada mediante la API oficial de Gmail.'
                    : 'Iniciá sesión con Google para habilitar el envío automático de los emails.'}
                </p>
              </div>
            </div>

            <div>
              {!hasToken ? (
                <button
                  onClick={handleSignIn}
                  disabled={isSigningIn}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-2 shadow-lg shadow-blue-600/30 transition-all active:scale-95 disabled:opacity-50"
                >
                  {isSigningIn ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <svg className="w-4 h-4" viewBox="0 0 24 24">
                      <path
                        fill="currentColor"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      />
                      <path
                        fill="currentColor"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        fill="currentColor"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                      />
                      <path
                        fill="currentColor"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                      />
                    </svg>
                  )}
                  <span>Conectar con Google</span>
                </button>
              ) : (
                <button
                  onClick={handleSignOut}
                  className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-slate-300 text-xs font-semibold flex items-center gap-1.5 transition-colors border border-white/10"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Desconectar</span>
                </button>
              )}
            </div>
          </div>

          {/* Section 2: Global Configuration & Recipients */}
          <div className="p-4 sm:p-5 rounded-2xl bg-[#0e1626] border border-white/10 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/10">
              <div>
                <div className="flex items-center gap-2">
                  <Bell className="w-4 h-4 text-emerald-400" />
                  <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono-code">
                    Estado de Automatización
                  </h3>
                </div>
                <p className="text-[11px] text-slate-400">
                  Dispara los emails automáticamente cuando falten 24 horas para cada partida.
                </p>
              </div>

              {/* Toggle Switch */}
              <button
                onClick={handleToggleAutoReminders}
                className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all border ${
                  settings.autoRemindersEnabled
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 shadow-lg shadow-emerald-500/10'
                    : 'bg-slate-800 text-slate-400 border-slate-700'
                }`}
              >
                <div
                  className={`w-2.5 h-2.5 rounded-full ${
                    settings.autoRemindersEnabled ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'
                  }`}
                />
                <span>
                  {settings.autoRemindersEnabled ? 'AUTOMÁTICO ACTIVADO' : 'AUTOMÁTICO PAUSADO'}
                </span>
              </button>
            </div>

            {/* Recipients list */}
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-2">
                Destinatarios Configurados ({settings.recipients.length}):
              </label>
              <div className="flex flex-wrap gap-2 mb-3">
                {settings.recipients.map((email) => (
                  <div
                    key={email}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-blue-950/60 border border-blue-500/30 text-blue-200 text-xs font-mono-code shadow-sm"
                  >
                    <Mail className="w-3.5 h-3.5 text-blue-400" />
                    <span>{email}</span>
                    {settings.recipients.length > 1 && (
                      <button
                        onClick={() => handleRemoveRecipient(email)}
                        className="text-slate-400 hover:text-rose-400 p-0.5 rounded transition-colors"
                        title="Quitar destinatario"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {/* Add recipient form */}
              <form onSubmit={handleAddRecipient} className="flex gap-2">
                <input
                  type="email"
                  placeholder="Agregar otro email (ej: viajero@ejemplo.com)"
                  value={newEmailInput}
                  onChange={(e) => setNewEmailInput(e.target.value)}
                  className="flex-1 px-3 py-1.5 rounded-xl bg-black/40 border border-white/10 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 font-mono-code"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold flex items-center gap-1 border border-white/15 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Agregar</span>
                </button>
              </form>
            </div>
          </div>

          {/* Section 3: Scheduled Chronological Timeline */}
          <div>
            <div className="flex items-center justify-between mb-3 px-1">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-blue-400" />
                <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono-code">
                  Cronograma de Salidas y Envíos (24h Previas)
                </h3>
              </div>
              <span className="text-[11px] text-slate-400 font-mono-code">
                {scheduledItems.length} tramos programados
              </span>
            </div>

            <div className="space-y-2.5">
              {scheduledItems.map((item) => (
                <div
                  key={item.id}
                  className="p-3.5 rounded-2xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/10 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                        item.tripType === 'flight'
                          ? 'bg-blue-600/20 border-blue-400/30 text-blue-400'
                          : 'bg-emerald-600/20 border-emerald-400/30 text-emerald-400'
                      }`}
                    >
                      {item.tripType === 'flight' ? (
                        <Plane className="w-4 h-4" />
                      ) : (
                        <Train className="w-4 h-4" />
                      )}
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white flex items-center gap-2 flex-wrap">
                        <span>{item.title}</span>
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono-code">
                        {item.subTitle}
                      </div>
                      <div className="flex items-center gap-3 text-[10px] font-mono-code mt-1 text-slate-300">
                        <span className="text-amber-300 flex items-center gap-1">
                          <Clock className="w-3 h-3 text-amber-400" />
                          Salida: {item.departureDate} • {item.departureTime} hs
                        </span>
                        <span className="text-emerald-400 font-semibold flex items-center gap-1">
                          <Bell className="w-3 h-3" />
                          Envío 24h: {formatDateTime(item.reminderScheduledTime)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                    {item.status === 'sent' ? (
                      <div className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-[11px] font-bold font-mono-code">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Enviado</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-blue-500/15 border border-blue-400/30 text-blue-300 text-[10px] font-mono-code">
                        <Clock className="w-3 h-3 text-blue-400" />
                        <span>Programado</span>
                      </div>
                    )}

                    {/* Manual Trigger / Test Button */}
                    <button
                      onClick={() => requestSendConfirmation(item)}
                      disabled={sendingId === item.tripId}
                      className="px-3 py-1.5 rounded-xl bg-blue-600/20 hover:bg-blue-600/40 text-blue-300 hover:text-white border border-blue-500/30 text-xs font-semibold flex items-center gap-1.5 transition-all active:scale-95 disabled:opacity-50"
                      title="Enviar un correo de prueba ahora mismo a todos los destinatarios"
                    >
                      {sendingId === item.tripId ? (
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Send className="w-3 h-3" />
                      )}
                      <span>Probar Envío</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section 4: Sent History Log */}
          {logs.length > 0 && (
            <div className="p-4 rounded-2xl bg-black/40 border border-white/10 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-300 uppercase tracking-wider font-mono-code">
                  Historial de Envíos Realizados
                </span>
                <span className="text-[10px] text-slate-500 font-mono-code">{logs.length} registros</span>
              </div>
              <div className="space-y-1.5 max-h-36 overflow-y-auto custom-scrollbar">
                {logs.map((log) => (
                  <div
                    key={log.id}
                    className="p-2 rounded-xl bg-white/[0.02] border border-white/5 flex items-center justify-between text-[11px] font-mono-code"
                  >
                    <div className="flex items-center gap-2 truncate">
                      {log.status === 'success' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      ) : (
                        <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                      )}
                      <span className="text-white truncate">{log.title}</span>
                      <span className="text-slate-500">➔ {log.recipients.join(', ')}</span>
                    </div>
                    <span className="text-slate-400 text-[10px] shrink-0 ml-2">
                      {new Date(log.sentAt).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 sm:p-5 bg-black/50 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-[11px] text-slate-400">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>
              Recordatorios configurados para <strong>agustinlauda@gmail.com</strong>,{' '}
              <strong>laura-leis@hotmail.com</strong> y <strong>flopyhansen2000@gmail.com</strong>.
            </span>
          </div>

          <button
            onClick={onClose}
            className="w-full sm:w-auto px-5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-colors border border-white/15"
          >
            Cerrar
          </button>
        </div>
      </motion.div>

      {/* Confirmation Dialog (Mandatory for Workspace Send Operations) */}
      <AnimatePresence>
        {confirmSendDialog?.isOpen && (
          <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md bg-[#0f172a] border border-blue-500/40 rounded-3xl p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-blue-600/20 border border-blue-400/40 flex items-center justify-center text-blue-400">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Confirmar Envío de Email</h3>
                  <p className="text-xs text-slate-400">Se enviará el recordatorio a través de Gmail</p>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-blue-950/40 border border-blue-500/20 space-y-1.5 text-xs text-slate-200">
                <p>
                  <strong>Viaje:</strong> {confirmSendDialog.tripTitle}
                </p>
                <p>
                  <strong>Destinatarios:</strong> {settings.recipients.join(', ')}
                </p>
                <p className="text-[11px] text-slate-400 pt-1">
                  Incluye número de vuelo/tren, terminal, horarios de salida/llegada, asiento, localizador PNR y
                  recomendaciones de check-in.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  onClick={() => setConfirmSendDialog(null)}
                  className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-slate-300 text-xs font-semibold transition-colors"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleExecuteSend}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-2 shadow-lg shadow-blue-600/30 transition-all"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Confirmar y Enviar</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
