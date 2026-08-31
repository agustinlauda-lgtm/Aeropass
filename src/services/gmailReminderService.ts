import { GoogleAuthProvider, signInWithPopup, onAuthStateChanged, User, getAuth } from 'firebase/auth';
import { app } from '../lib/firebase';
import { Flight, TrainJourney } from '../types/trip';
import { parseFlightDate } from '../utils/flightTiming';

const auth = getAuth(app);

// Google Workspace Gmail Send scope
export const GMAIL_SCOPES = ['https://www.googleapis.com/auth/gmail.send'];

const provider = new GoogleAuthProvider();
GMAIL_SCOPES.forEach((scope) => provider.addScope(scope));

// In-memory cache of the OAuth access token (per Skill guidelines)
let cachedAccessToken: string | null = null;
let isSigningIn = false;

// Default recipients requested by user
export const DEFAULT_RECIPIENTS = [
  'agustinlauda@gmail.com',
  'laura-leis@hotmail.com',
  'flopyhansen2000@gmail.com',
];

export interface ReminderLog {
  id: string;
  tripId: string;
  tripType: 'flight' | 'train';
  title: string;
  recipients: string[];
  sentAt: string;
  status: 'success' | 'failed';
  error?: string;
  messageId?: string;
}

export interface ReminderItem {
  id: string;
  tripId: string;
  tripType: 'flight' | 'train';
  title: string;
  subTitle: string;
  departureDate: string;
  departureTime: string;
  departureDateTime: Date;
  reminderScheduledTime: Date; // Exactly 24h before departure
  status: 'scheduled' | 'sent' | 'pending-auth' | 'past';
  lastSentAt?: string;
  recipients: string[];
}

const STORAGE_KEY_REMINDER_SETTINGS = 'aeropass_gmail_reminder_settings_v2';
const STORAGE_KEY_REMINDER_LOGS = 'aeropass_gmail_reminder_logs_v1';

export interface ReminderSettings {
  autoRemindersEnabled: boolean;
  recipients: string[];
  hoursBefore: number; // default 24
  lastCheckedAt?: string;
}

// Resilient Date parser for Train journeys
export function parseTrainDate(train: TrainJourney): Date {
  if (!train) return new Date();

  let year = 2026;
  let month = 8; // September
  let day = 5;
  let hours = 8;
  let minutes = 0;

  if (train.departureTime) {
    const timeMatch = train.departureTime.match(/(\d{1,2}):(\d{2})/);
    if (timeMatch) {
      hours = parseInt(timeMatch[1], 10);
      minutes = parseInt(timeMatch[2], 10);
    }
  }

  const rawDateStr = (train.departureDate || '').trim().toLowerCase();

  const monthsMap: Record<string, number> = {
    septiembre: 8, setiembre: 8, september: 8, sept: 8, sep: 8, set: 8,
    octubre: 9, october: 9, oct: 9,
    noviembre: 10, november: 10, nov: 10,
    diciembre: 11, december: 11, dic: 11,
    enero: 0, febrero: 1, marzo: 2, abril: 3, mayo: 4, junio: 5, julio: 6, agosto: 7,
  };

  for (const [key, val] of Object.entries(monthsMap)) {
    if (rawDateStr.includes(key)) {
      month = val;
      break;
    }
  }

  const strWithoutYear = rawDateStr.replace(/\b20\d{2}\b/g, '');
  const dayMatch = strWithoutYear.match(/(?:^|\s|[^\d])([0-3]?[0-9])(?:\s|[^\d]|$)/);
  if (dayMatch) {
    const parsedDay = parseInt(dayMatch[1], 10);
    if (parsedDay >= 1 && parsedDay <= 31) {
      day = parsedDay;
    }
  }

  return new Date(year, month, day, hours, minutes, 0, 0);
}

export const GmailReminderService = {
  // Auth state listener
  initAuth(
    onAuthSuccess?: (user: User, token: string) => void,
    onAuthFailure?: () => void
  ) {
    return onAuthStateChanged(auth, async (user: User | null) => {
      if (user) {
        if (cachedAccessToken) {
          if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
        } else if (!isSigningIn) {
          // Token needs fresh sign in
          if (onAuthFailure) onAuthFailure();
        }
      } else {
        cachedAccessToken = null;
        if (onAuthFailure) onAuthFailure();
      }
    });
  },

  // Interactive Sign in with Google (Popup)
  async signIn(): Promise<{ user: User; accessToken: string } | null> {
    try {
      isSigningIn = true;
      const result = await signInWithPopup(auth, provider);
      const credential = GoogleAuthProvider.credentialFromResult(result);
      if (!credential?.accessToken) {
        throw new Error('No se pudo obtener el token de acceso de Google');
      }
      cachedAccessToken = credential.accessToken;
      return { user: result.user, accessToken: cachedAccessToken };
    } catch (error) {
      console.error('Error al iniciar sesión con Google para Gmail:', error);
      throw error;
    } finally {
      isSigningIn = false;
    }
  },

  async getAccessToken(): Promise<string | null> {
    return cachedAccessToken;
  },

  async signOut() {
    await auth.signOut();
    cachedAccessToken = null;
  },

  getCurrentUser(): User | null {
    return auth.currentUser;
  },

  // Settings
  getSettings(): ReminderSettings {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_REMINDER_SETTINGS);
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          autoRemindersEnabled: parsed.autoRemindersEnabled ?? true,
          recipients: parsed.recipients?.length ? parsed.recipients : DEFAULT_RECIPIENTS,
          hoursBefore: parsed.hoursBefore ?? 24,
          lastCheckedAt: parsed.lastCheckedAt,
        };
      }
    } catch {
      // ignore
    }
    return {
      autoRemindersEnabled: true,
      recipients: DEFAULT_RECIPIENTS,
      hoursBefore: 24,
    };
  },

  saveSettings(settings: ReminderSettings) {
    try {
      localStorage.setItem(STORAGE_KEY_REMINDER_SETTINGS, JSON.stringify(settings));
    } catch (e) {
      console.error('Error guardando configuración de recordatorios:', e);
    }
  },

  // Sent Logs
  getLogs(): ReminderLog[] {
    try {
      const data = localStorage.getItem(STORAGE_KEY_REMINDER_LOGS);
      if (data) return JSON.parse(data);
    } catch {
      // ignore
    }
    return [];
  },

  addLog(log: ReminderLog) {
    const logs = this.getLogs();
    const updated = [log, ...logs].slice(0, 50);
    try {
      localStorage.setItem(STORAGE_KEY_REMINDER_LOGS, JSON.stringify(updated));
    } catch {
      // ignore
    }
  },

  isTripReminderSent(tripId: string): boolean {
    const logs = this.getLogs();
    return logs.some((l) => l.tripId === tripId && l.status === 'success');
  },

  // Build scheduled items list for UI overview
  getScheduledReminders(flights: Flight[], trains: TrainJourney[]): ReminderItem[] {
    const settings = this.getSettings();
    const hoursBefore = settings.hoursBefore || 24;
    const now = new Date();
    const logs = this.getLogs();

    const items: ReminderItem[] = [];

    // Process Flights
    flights.forEach((f) => {
      const depDate = parseFlightDate(f);
      const reminderTime = new Date(depDate.getTime() - hoursBefore * 60 * 60 * 1000);
      const isSent = logs.some((l) => l.tripId === f.id && l.status === 'success');
      const sentLog = logs.find((l) => l.tripId === f.id && l.status === 'success');

      let status: ReminderItem['status'] = 'scheduled';
      if (isSent) {
        status = 'sent';
      } else if (now.getTime() > depDate.getTime()) {
        status = 'past';
      } else if (!cachedAccessToken) {
        status = 'pending-auth';
      }

      items.push({
        id: `rem-flight-${f.id}`,
        tripId: f.id,
        tripType: 'flight',
        title: `Vuelo ${f.airline} ${f.flightNumber}: ${f.originCity} (${f.originIata}) ➔ ${f.destinationCity} (${f.destinationIata})`,
        subTitle: `Terminal: ${f.terminal || 'T1'} · PNR: ${f.pnrCode || 'N/A'} · Asiento: ${f.seat || 'Por Asignar'}`,
        departureDate: f.departureDate,
        departureTime: f.departureTime,
        departureDateTime: depDate,
        reminderScheduledTime: reminderTime,
        status,
        lastSentAt: sentLog?.sentAt,
        recipients: settings.recipients,
      });
    });

    // Process Trains
    trains.forEach((t) => {
      const depDate = parseTrainDate(t);
      const reminderTime = new Date(depDate.getTime() - hoursBefore * 60 * 60 * 1000);
      const isSent = logs.some((l) => l.tripId === t.id && l.status === 'success');
      const sentLog = logs.find((l) => l.tripId === t.id && l.status === 'success');

      let status: ReminderItem['status'] = 'scheduled';
      if (isSent) {
        status = 'sent';
      } else if (now.getTime() > depDate.getTime()) {
        status = 'past';
      } else if (!cachedAccessToken) {
        status = 'pending-auth';
      }

      items.push({
        id: `rem-train-${t.id}`,
        tripId: t.id,
        tripType: 'train',
        title: `Tren ${t.operator} ${t.trainNumber}: ${t.originCity} (${t.originStationCode}) ➔ ${t.destinationCity} (${t.destinationStationCode})`,
        subTitle: `${t.coach ? `Vagón: ${t.coach} · ` : ''}Asiento: ${t.seat || 'Libre'} · PNR: ${t.pnrCode || 'N/A'}`,
        departureDate: t.departureDate,
        departureTime: t.departureTime,
        departureDateTime: depDate,
        reminderScheduledTime: reminderTime,
        status,
        lastSentAt: sentLog?.sentAt,
        recipients: settings.recipients,
      });
    });

    // Sort by departure date/time
    return items.sort((a, b) => a.departureDateTime.getTime() - b.departureDateTime.getTime());
  },

  // Base64Url encoder for Gmail API RFC 2822 MIME
  toBase64Url(str: string): string {
    return btoa(unescape(encodeURIComponent(str)))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
  },

  // HTML Generator for Flight Email
  generateFlightEmailHtml(flight: Flight, recipientEmail: string): { subject: string; html: string } {
    const subject = `✈️ Recordatorio 24hs: Vuelo ${flight.airline} ${flight.flightNumber} (${flight.originIata} ➔ ${flight.destinationIata})`;

    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>${subject}</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #030712; color: #f8fafc;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #030712; padding: 24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" style="max-width: 600px; background-color: #0f172a; border-radius: 20px; overflow: hidden; border: 1px solid #1e293b; box-shadow: 0 10px 25px rgba(0,0,0,0.5);">
          <!-- Header -->
          <tr>
            <td style="background: linear-gradient(135deg, #1e3a8a, #2563eb); padding: 24px; text-align: center;">
              <span style="display: inline-block; background-color: rgba(255,255,255,0.2); color: #ffffff; padding: 4px 12px; border-radius: 9999px; font-size: 11px; font-weight: bold; letter-spacing: 1px; text-transform: uppercase;">
                AeroPass • Recordatorio de Viaje (24 Horas)
              </span>
              <h1 style="margin: 12px 0 4px 0; color: #ffffff; font-size: 24px; font-weight: 800;">
                ¡Tu vuelo sale mañana!
              </h1>
              <p style="margin: 0; color: #bfdbfe; font-size: 14px;">
                ${flight.airline} • Vuelo ${flight.flightNumber} (${flight.aircraft})
              </p>
            </td>
          </tr>

          <!-- Route Banner -->
          <tr>
            <td style="padding: 24px 20px; background-color: #090d16; border-bottom: 1px solid #1e293b;">
              <table role="presentation" width="100%">
                <tr>
                  <td width="42%" align="center">
                    <div style="font-size: 32px; font-weight: 900; color: #ffffff; font-family: monospace;">${flight.originIata}</div>
                    <div style="font-size: 13px; color: #94a3b8; font-weight: 600;">${flight.originCity}</div>
                    <div style="font-size: 11px; color: #64748b;">${flight.originAirportName}</div>
                    <div style="margin-top: 8px; font-size: 14px; font-weight: bold; color: #38bdf8;">${flight.departureTime} hs</div>
                    <div style="font-size: 11px; color: #cbd5e1;">${flight.departureDate}</div>
                  </td>
                  <td width="16%" align="center">
                    <div style="color: #60a5fa; font-size: 20px;">✈️</div>
                    <div style="font-size: 10px; color: #64748b; margin-top: 4px; font-family: monospace;">${flight.duration}</div>
                  </td>
                  <td width="42%" align="center">
                    <div style="font-size: 32px; font-weight: 900; color: #ffffff; font-family: monospace;">${flight.destinationIata}</div>
                    <div style="font-size: 13px; color: #94a3b8; font-weight: 600;">${flight.destinationCity}</div>
                    <div style="font-size: 11px; color: #64748b;">${flight.destinationAirportName}</div>
                    <div style="margin-top: 8px; font-size: 14px; font-weight: bold; color: #34d399;">${flight.arrivalTime} hs</div>
                    <div style="font-size: 11px; color: #cbd5e1;">${flight.arrivalDate}</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Key Details Grid -->
          <tr>
            <td style="padding: 20px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="8" style="background-color: #1e293b; border-radius: 14px; font-size: 13px;">
                <tr>
                  <td width="50%" style="color: #94a3b8; border-bottom: 1px solid #334155;">Código de Reserva (PNR):</td>
                  <td width="50%" align="right" style="color: #f8fafc; font-weight: bold; font-family: monospace; border-bottom: 1px solid #334155;">${flight.pnrCode || 'Por Confirmar'}</td>
                </tr>
                <tr>
                  <td style="color: #94a3b8; border-bottom: 1px solid #334155;">Terminal de Salida:</td>
                  <td align="right" style="color: #f8fafc; font-weight: bold; border-bottom: 1px solid #334155;">${flight.terminal || 'T1'}</td>
                </tr>
                <tr>
                  <td style="color: #94a3b8; border-bottom: 1px solid #334155;">Puerta / Gate:</td>
                  <td align="right" style="color: #f8fafc; font-weight: bold; border-bottom: 1px solid #334155;">${flight.gate || 'Por Confirmar en Pantalla'}</td>
                </tr>
                <tr>
                  <td style="color: #94a3b8; border-bottom: 1px solid #334155;">Asiento Asignado:</td>
                  <td align="right" style="color: #f8fafc; font-weight: bold; font-family: monospace; border-bottom: 1px solid #334155;">${flight.seat || 'Por Asignar'}</td>
                </tr>
                <tr>
                  <td style="color: #94a3b8;">Pasajero:</td>
                  <td align="right" style="color: #f8fafc; font-weight: bold;">${flight.passengerName || 'AGUSTIN LAUDA'}</td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Checklist & Tips -->
          <tr>
            <td style="padding: 0 20px 20px 20px;">
              <div style="background-color: rgba(37, 99, 235, 0.1); border: 1px solid rgba(59, 130, 246, 0.3); border-radius: 12px; padding: 14px;">
                <div style="font-weight: bold; color: #60a5fa; font-size: 13px; margin-bottom: 6px;">
                  📋 Recomendaciones para el Check-in:
                </div>
                <ul style="margin: 0; padding-left: 18px; color: #cbd5e1; font-size: 12px; line-height: 1.6;">
                  <li>El Check-in online ya se encuentra disponible en la web de <strong>${flight.airline}</strong>.</li>
                  <li>Llegar al aeropuerto <strong>3 horas antes</strong> para vuelos internacionales y <strong>2 horas antes</strong> para cabotaje.</li>
                  <li>Tener pasaporte y boarding pass listos en el móvil.</li>
                </ul>
              </div>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #030712; padding: 16px; text-align: center; border-top: 1px solid #1e293b;">
              <p style="margin: 0; font-size: 11px; color: #64748b;">
                Enviado automáticamente por <strong>AeroPass</strong> a <em>${recipientEmail}</em>.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
    `;

    return { subject, html };
  },

  // HTML Generator for Train Email
  generateTrainEmailHtml(train: TrainJourney, recipientEmail: string): { subject: string; html: string } {
    const subject = `🚆 Recordatorio 24hs: Tren ${train.operator} ${train.trainNumber} (${train.originCity} ➔ ${train.destinationCity})`;

    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>${subject}</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #030712; color: #f8fafc;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #030712; padding: 24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" style="max-width: 600px; background-color: #0f172a; border-radius: 20px; overflow: hidden; border: 1px solid #1e293b; box-shadow: 0 10px 25px rgba(0,0,0,0.5);">
          <!-- Header -->
          <tr>
            <td style="background: linear-gradient(135deg, #065f46, #059669); padding: 24px; text-align: center;">
              <span style="display: inline-block; background-color: rgba(255,255,255,0.2); color: #ffffff; padding: 4px 12px; border-radius: 9999px; font-size: 11px; font-weight: bold; letter-spacing: 1px; text-transform: uppercase;">
                AeroPass • Trayecto en Tren (24 Horas)
              </span>
              <h1 style="margin: 12px 0 4px 0; color: #ffffff; font-size: 24px; font-weight: 800;">
                ¡Tu tren sale mañana!
              </h1>
              <p style="margin: 0; color: #a7f3d0; font-size: 14px;">
                ${train.operator} • Tren ${train.trainNumber} (${train.trainType})
              </p>
            </td>
          </tr>

          <!-- Route Banner -->
          <tr>
            <td style="padding: 24px 20px; background-color: #090d16; border-bottom: 1px solid #1e293b;">
              <table role="presentation" width="100%">
                <tr>
                  <td width="42%" align="center">
                    <div style="font-size: 26px; font-weight: 900; color: #ffffff; font-family: monospace;">${train.originStationCode}</div>
                    <div style="font-size: 13px; color: #34d399; font-weight: 700;">${train.originCity}</div>
                    <div style="font-size: 11px; color: #64748b;">${train.originStationName}</div>
                    <div style="margin-top: 8px; font-size: 14px; font-weight: bold; color: #10b981;">${train.departureTime} hs</div>
                    <div style="font-size: 11px; color: #cbd5e1;">${train.departureDate}</div>
                  </td>
                  <td width="16%" align="center">
                    <div style="color: #34d399; font-size: 22px;">🚄</div>
                    <div style="font-size: 10px; color: #64748b; margin-top: 4px; font-family: monospace;">${train.duration}</div>
                  </td>
                  <td width="42%" align="center">
                    <div style="font-size: 26px; font-weight: 900; color: #ffffff; font-family: monospace;">${train.destinationStationCode}</div>
                    <div style="font-size: 13px; color: #22d3ee; font-weight: 700;">${train.destinationCity}</div>
                    <div style="font-size: 11px; color: #64748b;">${train.destinationStationName}</div>
                    <div style="margin-top: 8px; font-size: 14px; font-weight: bold; color: #06b6d4;">${train.arrivalTime} hs</div>
                    <div style="font-size: 11px; color: #cbd5e1;">${train.arrivalDate}</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Key Details Grid -->
          <tr>
            <td style="padding: 20px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="8" style="background-color: #1e293b; border-radius: 14px; font-size: 13px;">
                <tr>
                  <td width="50%" style="color: #94a3b8; border-bottom: 1px solid #334155;">Código PNR / Billete:</td>
                  <td width="50%" align="right" style="color: #f8fafc; font-weight: bold; font-family: monospace; border-bottom: 1px solid #334155;">${train.pnrCode || 'N/A'}</td>
                </tr>
                ${train.coach ? `
                <tr>
                  <td style="color: #94a3b8; border-bottom: 1px solid #334155;">Vagón (Carrozza / Coach):</td>
                  <td align="right" style="color: #f8fafc; font-weight: bold; font-family: monospace; border-bottom: 1px solid #334155;">${train.coach}</td>
                </tr>` : ''}
                <tr>
                  <td style="color: #94a3b8; border-bottom: 1px solid #334155;">Asiento (Posto / Seat):</td>
                  <td align="right" style="color: #f8fafc; font-weight: bold; font-family: monospace; border-bottom: 1px solid #334155;">${train.seat || 'Libre'}</td>
                </tr>
                <tr>
                  <td style="color: #94a3b8; border-bottom: 1px solid #334155;">Andén / Binario:</td>
                  <td align="right" style="color: #f8fafc; font-weight: bold; border-bottom: 1px solid #334155;">${train.platform || 'Ver Pantallas en Estación'}</td>
                </tr>
                <tr>
                  <td style="color: #94a3b8;">Clase de Servicio:</td>
                  <td align="right" style="color: #34d399; font-weight: bold;">${train.travelClass || 'Standard'}</td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Tips -->
          <tr>
            <td style="padding: 0 20px 20px 20px;">
              <div style="background-color: rgba(16, 185, 129, 0.1); border: 1px solid rgba(16, 185, 129, 0.3); border-radius: 12px; padding: 14px;">
                <div style="font-weight: bold; color: #34d399; font-size: 13px; margin-bottom: 6px;">
                  🚆 Indicaciones para la estación de tren:
                </div>
                <ul style="margin: 0; padding-left: 18px; color: #cbd5e1; font-size: 12px; line-height: 1.6;">
                  <li>Presentarse en la estación al menos <strong>20-30 minutos antes</strong> de la salida.</li>
                  <li>Revisar los monitores de la estación para confirmar el <em>Binario / Andén</em> de salida.</li>
                  <li>Tener el código QR del billete a mano para el control a bordo.</li>
                </ul>
              </div>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #030712; padding: 16px; text-align: center; border-top: 1px solid #1e293b;">
              <p style="margin: 0; font-size: 11px; color: #64748b;">
                Enviado automáticamente por <strong>AeroPass</strong> a <em>${recipientEmail}</em>.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
    `;

    return { subject, html };
  },

  // Send single raw email via Gmail API
  async sendEmail(toEmail: string, subject: string, htmlBody: string): Promise<{ success: boolean; id?: string; error?: string }> {
    const token = await this.getAccessToken();
    if (!token) {
      return { success: false, error: 'No hay sesión de Google activa con permisos de Gmail' };
    }

    const utf8Subject = `=?utf-8?B?${btoa(unescape(encodeURIComponent(subject)))}?=`;
    const messageParts = [
      `To: ${toEmail}`,
      'Content-Type: text/html; charset=utf-8',
      'MIME-Version: 1.0',
      `Subject: ${utf8Subject}`,
      '',
      htmlBody,
    ];

    const rawMessage = messageParts.join('\r\n');
    const encodedMessage = this.toBase64Url(rawMessage);

    try {
      const response = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          raw: encodedMessage,
        }),
      });

      if (!response.ok) {
        const errJson = await response.json().catch(() => ({}));
        throw new Error(errJson.error?.message || `Error HTTP ${response.status} al enviar correo`);
      }

      const result = await response.json();
      return { success: true, id: result.id };
    } catch (err: any) {
      console.error('Error enviando correo a', toEmail, err);
      return { success: false, error: err.message || 'Error desconocido al enviar email' };
    }
  },

  // Send reminder for a specific flight to all recipients
  async sendFlightReminder(flight: Flight, customRecipients?: string[]): Promise<{ success: boolean; results: Record<string, boolean>; error?: string }> {
    const recipients = customRecipients || this.getSettings().recipients;
    const results: Record<string, boolean> = {};
    let anySuccess = false;
    let lastError = '';

    for (const email of recipients) {
      const { subject, html } = this.generateFlightEmailHtml(flight, email);
      const res = await this.sendEmail(email, subject, html);
      results[email] = res.success;
      if (res.success) {
        anySuccess = true;
      } else {
        lastError = res.error || 'Error al enviar';
      }
    }

    this.addLog({
      id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      tripId: flight.id,
      tripType: 'flight',
      title: `Vuelo ${flight.airline} ${flight.flightNumber}: ${flight.originIata} ➔ ${flight.destinationIata}`,
      recipients,
      sentAt: new Date().toISOString(),
      status: anySuccess ? 'success' : 'failed',
      error: anySuccess ? undefined : lastError,
    });

    return { success: anySuccess, results, error: anySuccess ? undefined : lastError };
  },

  // Send reminder for a specific train to all recipients
  async sendTrainReminder(train: TrainJourney, customRecipients?: string[]): Promise<{ success: boolean; results: Record<string, boolean>; error?: string }> {
    const recipients = customRecipients || this.getSettings().recipients;
    const results: Record<string, boolean> = {};
    let anySuccess = false;
    let lastError = '';

    for (const email of recipients) {
      const { subject, html } = this.generateTrainEmailHtml(train, email);
      const res = await this.sendEmail(email, subject, html);
      results[email] = res.success;
      if (res.success) {
        anySuccess = true;
      } else {
        lastError = res.error || 'Error al enviar';
      }
    }

    this.addLog({
      id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      tripId: train.id,
      tripType: 'train',
      title: `Tren ${train.operator} ${train.trainNumber}: ${train.originStationCode} ➔ ${train.destinationStationCode}`,
      recipients,
      sentAt: new Date().toISOString(),
      status: anySuccess ? 'success' : 'failed',
      error: anySuccess ? undefined : lastError,
    });

    return { success: anySuccess, results, error: anySuccess ? undefined : lastError };
  },

  // Background auto-trigger check: scans for any trip whose 24h window has opened and sends email
  async checkAndDispatchUpcomingReminders(flights: Flight[], trains: TrainJourney[]): Promise<number> {
    const settings = this.getSettings();
    if (!settings.autoRemindersEnabled) return 0;

    const token = await this.getAccessToken();
    if (!token) return 0;

    const now = new Date();
    const hoursBefore = settings.hoursBefore || 24;
    let sentCount = 0;

    // 1. Check Flights
    for (const flight of flights) {
      const depDate = parseFlightDate(flight);
      const scheduledTime = new Date(depDate.getTime() - hoursBefore * 60 * 60 * 1000);

      // Condition: Now is past or equal to scheduledTime, but flight hasn't departed yet
      if (now.getTime() >= scheduledTime.getTime() && now.getTime() < depDate.getTime()) {
        if (!this.isTripReminderSent(flight.id)) {
          console.log(`[Auto-Reminder] Disparando recordatorio 24h para vuelo ${flight.flightNumber}`);
          const res = await this.sendFlightReminder(flight);
          if (res.success) sentCount++;
        }
      }
    }

    // 2. Check Trains
    for (const train of trains) {
      const depDate = parseTrainDate(train);
      const scheduledTime = new Date(depDate.getTime() - hoursBefore * 60 * 60 * 1000);

      if (now.getTime() >= scheduledTime.getTime() && now.getTime() < depDate.getTime()) {
        if (!this.isTripReminderSent(train.id)) {
          console.log(`[Auto-Reminder] Disparando recordatorio 24h para tren ${train.trainNumber}`);
          const res = await this.sendTrainReminder(train);
          if (res.success) sentCount++;
        }
      }
    }

    return sentCount;
  },
};
