import type { ExportFormatId } from '../../types/poster';

export interface SafeZoneInsets {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export interface ExportFormatSpec {
  id: ExportFormatId;
  width: number;
  height: number;
  aspectRatio: string;
  labelEn: string;
  labelTe: string;
  descriptionTe: string;
  descriptionEn: string;
  safeZones: SafeZoneInsets;
}

export interface SafeContentRect {
  x: number;
  y: number;
  width: number;
  height: number;
  right: number;
  bottom: number;
}

export const EXPORT_FORMATS: Record<ExportFormatId, ExportFormatSpec> = {
  'whatsapp-status': {
    id: 'whatsapp-status',
    width: 1080,
    height: 1920,
    aspectRatio: '9:16',
    labelEn: 'WhatsApp Status (9:16)',
    labelTe: 'వాట్సాప్ స్టేటస్',
    descriptionTe: 'స్టేటస్ పైభాగం & క్రింది బార్లకు సేఫ్ జోన్‌తో',
    descriptionEn: 'Full-screen vertical story with top/bottom status UI safe zones',
    safeZones: { top: 180, bottom: 220, left: 72, right: 72 },
  },
  'whatsapp-group': {
    id: 'whatsapp-group',
    width: 1080,
    height: 1350,
    aspectRatio: '4:5',
    labelEn: 'WhatsApp Group (4:5)',
    labelTe: 'వాట్సాప్ గ్రూప్',
    descriptionTe: 'గ్రూప్ చాట్ & ఫీడ్‌లో స్పష్టంగా కనిపించే పరిమాణం',
    descriptionEn: 'Tall portrait flyer ideal for WhatsApp groups & Instagram feed',
    safeZones: { top: 84, bottom: 84, left: 68, right: 68 },
  },
  square: {
    id: 'square',
    width: 1080,
    height: 1080,
    aspectRatio: '1:1',
    labelEn: 'Square (1:1)',
    labelTe: 'స్క్వేర్',
    descriptionTe: 'ప్రతిచోటా షేర్ చేయడానికి చతురస్రాకార పోస్టర్',
    descriptionEn: 'Balanced square card for WhatsApp forwards, Facebook & bulletins',
    safeZones: { top: 72, bottom: 72, left: 68, right: 68 },
  },
};

export const EXPORT_FORMAT_LIST: ExportFormatSpec[] = [
  EXPORT_FORMATS['whatsapp-status'],
  EXPORT_FORMATS['whatsapp-group'],
  EXPORT_FORMATS.square,
];

export function getExportFormat(formatId: ExportFormatId): ExportFormatSpec {
  return EXPORT_FORMATS[formatId] ?? EXPORT_FORMATS['whatsapp-status'];
}

export function getSafeContentRect(format: ExportFormatSpec): SafeContentRect {
  const { safeZones, width, height } = format;
  return {
    x: safeZones.left,
    y: safeZones.top,
    width: width - safeZones.left - safeZones.right,
    height: height - safeZones.top - safeZones.bottom,
    right: width - safeZones.right,
    bottom: height - safeZones.bottom,
  };
}
