export interface WilayaInfo {
  code: string;
  nameEn: string;
  nameAr: string;
  region: 'NORTH_CENTER' | 'NORTH_EAST' | 'NORTH_WEST' | 'HIGH_PLATEAUS' | 'SOUTH';
  /** Normalized SVG coordinates on a 600x520 Algeria map canvas */
  cx: number;
  cy: number;
  baselineCompliance: number;
  baselineMeanStaturePrimaryCm: number;
  baselineSchoolsCount: number;
}

export const WILAYAS: WilayaInfo[] = [
  { code: '01', nameEn: 'Adrar', nameAr: 'أدرار', region: 'SOUTH', cx: 205, cy: 310, baselineCompliance: 48, baselineMeanStaturePrimaryCm: 132.1, baselineSchoolsCount: 215 },
  { code: '02', nameEn: 'Chlef', nameAr: 'الشلف', region: 'NORTH_CENTER', cx: 245, cy: 62, baselineCompliance: 56, baselineMeanStaturePrimaryCm: 133.4, baselineSchoolsCount: 410 },
  { code: '03', nameEn: 'Laghouat', nameAr: 'الأغواط', region: 'HIGH_PLATEAUS', cx: 285, cy: 155, baselineCompliance: 52, baselineMeanStaturePrimaryCm: 132.8, baselineSchoolsCount: 245 },
  { code: '04', nameEn: 'Oum El Bouaghi', nameAr: 'أم البواقي', region: 'NORTH_EAST', cx: 422, cy: 84, baselineCompliance: 59, baselineMeanStaturePrimaryCm: 133.9, baselineSchoolsCount: 330 },
  { code: '05', nameEn: 'Batna', nameAr: 'باتنة', region: 'NORTH_EAST', cx: 392, cy: 96, baselineCompliance: 61, baselineMeanStaturePrimaryCm: 134.1, baselineSchoolsCount: 540 },
  { code: '06', nameEn: 'Béjaïa', nameAr: 'بجاية', region: 'NORTH_EAST', cx: 356, cy: 50, baselineCompliance: 68, baselineMeanStaturePrimaryCm: 134.8, baselineSchoolsCount: 470 },
  { code: '07', nameEn: 'Biskra', nameAr: 'بسكرة', region: 'SOUTH', cx: 382, cy: 138, baselineCompliance: 54, baselineMeanStaturePrimaryCm: 132.6, baselineSchoolsCount: 390 },
  { code: '08', nameEn: 'Béchar', nameAr: 'بشار', region: 'SOUTH', cx: 135, cy: 205, baselineCompliance: 51, baselineMeanStaturePrimaryCm: 132.4, baselineSchoolsCount: 190 },
  { code: '09', nameEn: 'Blida', nameAr: 'البليدة', region: 'NORTH_CENTER', cx: 295, cy: 56, baselineCompliance: 67, baselineMeanStaturePrimaryCm: 135.2, baselineSchoolsCount: 480 },
  { code: '10', nameEn: 'Bouira', nameAr: 'البويرة', region: 'NORTH_CENTER', cx: 330, cy: 62, baselineCompliance: 60, baselineMeanStaturePrimaryCm: 134.0, baselineSchoolsCount: 380 },
  { code: '11', nameEn: 'Tamanrasset', nameAr: 'تمنراست', region: 'SOUTH', cx: 355, cy: 425, baselineCompliance: 44, baselineMeanStaturePrimaryCm: 131.9, baselineSchoolsCount: 145 },
  { code: '12', nameEn: 'Tébessa', nameAr: 'تبسة', region: 'NORTH_EAST', cx: 455, cy: 102, baselineCompliance: 53, baselineMeanStaturePrimaryCm: 133.0, baselineSchoolsCount: 340 },
  { code: '13', nameEn: 'Tlemcen', nameAr: 'تلمسان', region: 'NORTH_WEST', cx: 138, cy: 84, baselineCompliance: 63, baselineMeanStaturePrimaryCm: 134.5, baselineSchoolsCount: 495 },
  { code: '14', nameEn: 'Tiaret', nameAr: 'تيارت', region: 'HIGH_PLATEAUS', cx: 238, cy: 102, baselineCompliance: 55, baselineMeanStaturePrimaryCm: 133.3, baselineSchoolsCount: 420 },
  { code: '15', nameEn: 'Tizi Ouzou', nameAr: 'تيزي وزو', region: 'NORTH_CENTER', cx: 336, cy: 44, baselineCompliance: 71, baselineMeanStaturePrimaryCm: 135.4, baselineSchoolsCount: 560 },
  { code: '16', nameEn: 'Algiers', nameAr: 'الجزائر', region: 'NORTH_CENTER', cx: 302, cy: 42, baselineCompliance: 74, baselineMeanStaturePrimaryCm: 136.0, baselineSchoolsCount: 890 },
  { code: '17', nameEn: 'Djelfa', nameAr: 'الجلفة', region: 'HIGH_PLATEAUS', cx: 302, cy: 124, baselineCompliance: 49, baselineMeanStaturePrimaryCm: 132.5, baselineSchoolsCount: 510 },
  { code: '18', nameEn: 'Jijel', nameAr: 'جيجل', region: 'NORTH_EAST', cx: 378, cy: 46, baselineCompliance: 78, baselineMeanStaturePrimaryCm: 134.9, baselineSchoolsCount: 365 },
  { code: '19', nameEn: 'Sétif', nameAr: 'سطيف', region: 'NORTH_EAST', cx: 376, cy: 72, baselineCompliance: 45, baselineMeanStaturePrimaryCm: 134.2, baselineSchoolsCount: 720 },
  { code: '20', nameEn: 'Saïda', nameAr: 'سعيدة', region: 'HIGH_PLATEAUS', cx: 196, cy: 108, baselineCompliance: 54, baselineMeanStaturePrimaryCm: 133.2, baselineSchoolsCount: 220 },
  { code: '21', nameEn: 'Skikda', nameAr: 'سكيكدة', region: 'NORTH_EAST', cx: 405, cy: 46, baselineCompliance: 64, baselineMeanStaturePrimaryCm: 134.6, baselineSchoolsCount: 440 },
  { code: '22', nameEn: 'Sidi Bel Abbès', nameAr: 'سيدي بلعباس', region: 'NORTH_WEST', cx: 168, cy: 88, baselineCompliance: 62, baselineMeanStaturePrimaryCm: 134.3, baselineSchoolsCount: 360 },
  { code: '23', nameEn: 'Annaba', nameAr: 'عنابة', region: 'NORTH_EAST', cx: 434, cy: 46, baselineCompliance: 69, baselineMeanStaturePrimaryCm: 135.1, baselineSchoolsCount: 310 },
  { code: '24', nameEn: 'Guelma', nameAr: 'قالمة', region: 'NORTH_EAST', cx: 428, cy: 62, baselineCompliance: 58, baselineMeanStaturePrimaryCm: 133.8, baselineSchoolsCount: 295 },
  { code: '25', nameEn: 'Constantine', nameAr: 'قسنطينة', region: 'NORTH_EAST', cx: 404, cy: 68, baselineCompliance: 72, baselineMeanStaturePrimaryCm: 135.3, baselineSchoolsCount: 460 },
  { code: '26', nameEn: 'Médéa', nameAr: 'المدية', region: 'NORTH_CENTER', cx: 292, cy: 74, baselineCompliance: 57, baselineMeanStaturePrimaryCm: 133.7, baselineSchoolsCount: 450 },
  { code: '27', nameEn: 'Mostaganem', nameAr: 'مستغانم', region: 'NORTH_WEST', cx: 205, cy: 64, baselineCompliance: 60, baselineMeanStaturePrimaryCm: 134.1, baselineSchoolsCount: 370 },
  { code: '28', nameEn: 'M\'Sila', nameAr: 'المسيلة', region: 'HIGH_PLATEAUS', cx: 342, cy: 102, baselineCompliance: 50, baselineMeanStaturePrimaryCm: 132.9, baselineSchoolsCount: 530 },
  { code: '29', nameEn: 'Mascara', nameAr: 'معسكر', region: 'NORTH_WEST', cx: 202, cy: 84, baselineCompliance: 57, baselineMeanStaturePrimaryCm: 133.6, baselineSchoolsCount: 410 },
  { code: '30', nameEn: 'Ouargla', nameAr: 'ورقلة', region: 'SOUTH', cx: 368, cy: 205, baselineCompliance: 62, baselineMeanStaturePrimaryCm: 133.1, baselineSchoolsCount: 265 },
  { code: '31', nameEn: 'Oran', nameAr: 'وهران', region: 'NORTH_WEST', cx: 175, cy: 64, baselineCompliance: 70, baselineMeanStaturePrimaryCm: 135.5, baselineSchoolsCount: 620 },
  { code: '32', nameEn: 'El Bayadh', nameAr: 'البيض', region: 'HIGH_PLATEAUS', cx: 215, cy: 146, baselineCompliance: 47, baselineMeanStaturePrimaryCm: 132.3, baselineSchoolsCount: 195 },
  { code: '33', nameEn: 'Illizi', nameAr: 'إليزي', region: 'SOUTH', cx: 458, cy: 345, baselineCompliance: 46, baselineMeanStaturePrimaryCm: 132.0, baselineSchoolsCount: 85 },
  { code: '34', nameEn: 'Bordj Bou Arréridj', nameAr: 'برج بوعريريج', region: 'NORTH_EAST', cx: 354, cy: 76, baselineCompliance: 58, baselineMeanStaturePrimaryCm: 134.0, baselineSchoolsCount: 350 },
  { code: '35', nameEn: 'Boumerdès', nameAr: 'بومرداس', region: 'NORTH_CENTER', cx: 318, cy: 44, baselineCompliance: 66, baselineMeanStaturePrimaryCm: 135.0, baselineSchoolsCount: 405 },
  { code: '36', nameEn: 'El Tarf', nameAr: 'الطارف', region: 'NORTH_EAST', cx: 452, cy: 48, baselineCompliance: 56, baselineMeanStaturePrimaryCm: 133.7, baselineSchoolsCount: 245 },
  { code: '37', nameEn: 'Tindouf', nameAr: 'تندوف', region: 'SOUTH', cx: 65, cy: 295, baselineCompliance: 45, baselineMeanStaturePrimaryCm: 131.8, baselineSchoolsCount: 70 },
  { code: '38', nameEn: 'Tissemsilt', nameAr: 'تيسمسيلت', region: 'HIGH_PLATEAUS', cx: 256, cy: 84, baselineCompliance: 51, baselineMeanStaturePrimaryCm: 133.0, baselineSchoolsCount: 215 },
  { code: '39', nameEn: 'El Oued', nameAr: 'الوادي', region: 'SOUTH', cx: 422, cy: 168, baselineCompliance: 55, baselineMeanStaturePrimaryCm: 132.7, baselineSchoolsCount: 380 },
  { code: '40', nameEn: 'Khenchela', nameAr: 'خنشلة', region: 'NORTH_EAST', cx: 425, cy: 102, baselineCompliance: 54, baselineMeanStaturePrimaryCm: 133.5, baselineSchoolsCount: 255 },
  { code: '41', nameEn: 'Souk Ahras', nameAr: 'سوق أهراس', region: 'NORTH_EAST', cx: 452, cy: 68, baselineCompliance: 55, baselineMeanStaturePrimaryCm: 133.6, baselineSchoolsCount: 270 },
  { code: '42', nameEn: 'Tipaza', nameAr: 'تيبازة', region: 'NORTH_CENTER', cx: 274, cy: 46, baselineCompliance: 67, baselineMeanStaturePrimaryCm: 134.9, baselineSchoolsCount: 325 },
  { code: '43', nameEn: 'Mila', nameAr: 'ميلة', region: 'NORTH_EAST', cx: 388, cy: 62, baselineCompliance: 59, baselineMeanStaturePrimaryCm: 134.1, baselineSchoolsCount: 390 },
  { code: '44', nameEn: 'Aïn Defla', nameAr: 'عين الدفلى', region: 'NORTH_CENTER', cx: 268, cy: 64, baselineCompliance: 56, baselineMeanStaturePrimaryCm: 133.5, baselineSchoolsCount: 415 },
  { code: '45', nameEn: 'Naâma', nameAr: 'النعامة', region: 'HIGH_PLATEAUS', cx: 165, cy: 146, baselineCompliance: 48, baselineMeanStaturePrimaryCm: 132.2, baselineSchoolsCount: 160 },
  { code: '46', nameEn: 'Aïn Témouchent', nameAr: 'عين تموشنت', region: 'NORTH_WEST', cx: 152, cy: 70, baselineCompliance: 64, baselineMeanStaturePrimaryCm: 134.4, baselineSchoolsCount: 235 },
  { code: '47', nameEn: 'Ghardaïa', nameAr: 'غرداية', region: 'SOUTH', cx: 318, cy: 205, baselineCompliance: 60, baselineMeanStaturePrimaryCm: 133.2, baselineSchoolsCount: 225 },
  { code: '48', nameEn: 'Relizane', nameAr: 'غليزان', region: 'NORTH_WEST', cx: 224, cy: 76, baselineCompliance: 53, baselineMeanStaturePrimaryCm: 133.3, baselineSchoolsCount: 395 },
  { code: '49', nameEn: 'Timimoun', nameAr: 'تيميمون', region: 'SOUTH', cx: 232, cy: 258, baselineCompliance: 47, baselineMeanStaturePrimaryCm: 132.0, baselineSchoolsCount: 95 },
  { code: '50', nameEn: 'Bordj Badji Mokhtar', nameAr: 'برج باجي مختار', region: 'SOUTH', cx: 235, cy: 425, baselineCompliance: 41, baselineMeanStaturePrimaryCm: 131.5, baselineSchoolsCount: 45 },
  { code: '51', nameEn: 'Ouled Djellal', nameAr: 'أولاد جلال', region: 'SOUTH', cx: 356, cy: 146, baselineCompliance: 52, baselineMeanStaturePrimaryCm: 132.5, baselineSchoolsCount: 110 },
  { code: '52', nameEn: 'Béni Abbès', nameAr: 'بني عباس', region: 'SOUTH', cx: 155, cy: 255, baselineCompliance: 49, baselineMeanStaturePrimaryCm: 132.1, baselineSchoolsCount: 75 },
  { code: '53', nameEn: 'In Salah', nameAr: 'عين صالح', region: 'SOUTH', cx: 295, cy: 320, baselineCompliance: 46, baselineMeanStaturePrimaryCm: 131.9, baselineSchoolsCount: 80 },
  { code: '54', nameEn: 'In Guezzam', nameAr: 'عين قزام', region: 'SOUTH', cx: 332, cy: 482, baselineCompliance: 40, baselineMeanStaturePrimaryCm: 131.4, baselineSchoolsCount: 42 },
  { code: '55', nameEn: 'Touggourt', nameAr: 'تقرت', region: 'SOUTH', cx: 396, cy: 184, baselineCompliance: 57, baselineMeanStaturePrimaryCm: 132.8, baselineSchoolsCount: 175 },
  { code: '56', nameEn: 'Djanet', nameAr: 'جانت', region: 'SOUTH', cx: 486, cy: 408, baselineCompliance: 45, baselineMeanStaturePrimaryCm: 131.8, baselineSchoolsCount: 55 },
  { code: '57', nameEn: 'El M\'Ghair', nameAr: 'المغير', region: 'SOUTH', cx: 395, cy: 154, baselineCompliance: 54, baselineMeanStaturePrimaryCm: 132.6, baselineSchoolsCount: 120 },
  { code: '58', nameEn: 'El Meniaa', nameAr: 'المنيعة', region: 'SOUTH', cx: 288, cy: 245, baselineCompliance: 51, baselineMeanStaturePrimaryCm: 132.3, baselineSchoolsCount: 85 },
];

export function getWilayaByCode(code: string): WilayaInfo | undefined {
  return WILAYAS.find((w) => w.code === code.padStart(2, '0'));
}
