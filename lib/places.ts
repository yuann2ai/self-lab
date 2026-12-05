export interface Place {
  id: string;
  name: string;
  longitude: number;
  timeZone: string;
}

export const PLACES: Place[] = [
  { id: "seoul", name: "서울", longitude: 126.98, timeZone: "Asia/Seoul" },
  { id: "incheon", name: "인천", longitude: 126.7, timeZone: "Asia/Seoul" },
  { id: "suwon", name: "수원·경기 남부", longitude: 127.03, timeZone: "Asia/Seoul" },
  { id: "chuncheon", name: "춘천", longitude: 127.73, timeZone: "Asia/Seoul" },
  { id: "gangneung", name: "강릉", longitude: 128.9, timeZone: "Asia/Seoul" },
  { id: "cheongju", name: "청주", longitude: 127.49, timeZone: "Asia/Seoul" },
  { id: "daejeon", name: "대전", longitude: 127.38, timeZone: "Asia/Seoul" },
  { id: "jeonju", name: "전주", longitude: 127.15, timeZone: "Asia/Seoul" },
  { id: "gwangju", name: "광주", longitude: 126.85, timeZone: "Asia/Seoul" },
  { id: "daegu", name: "대구", longitude: 128.6, timeZone: "Asia/Seoul" },
  { id: "pohang", name: "포항", longitude: 129.36, timeZone: "Asia/Seoul" },
  { id: "ulsan", name: "울산", longitude: 129.31, timeZone: "Asia/Seoul" },
  { id: "changwon", name: "창원", longitude: 128.68, timeZone: "Asia/Seoul" },
  { id: "busan", name: "부산", longitude: 129.08, timeZone: "Asia/Seoul" },
  { id: "jeju", name: "제주", longitude: 126.53, timeZone: "Asia/Seoul" },
  { id: "pyongyang", name: "평양", longitude: 125.75, timeZone: "Asia/Pyongyang" },
  { id: "tokyo", name: "도쿄", longitude: 139.69, timeZone: "Asia/Tokyo" },
  { id: "beijing", name: "베이징", longitude: 116.4, timeZone: "Asia/Shanghai" },
  { id: "shanghai", name: "상하이", longitude: 121.47, timeZone: "Asia/Shanghai" },
  { id: "la", name: "로스앤젤레스", longitude: -118.24, timeZone: "America/Los_Angeles" },
  { id: "ny", name: "뉴욕", longitude: -74.0, timeZone: "America/New_York" },
  { id: "london", name: "런던", longitude: -0.13, timeZone: "Europe/London" },
  { id: "sydney", name: "시드니", longitude: 151.21, timeZone: "Australia/Sydney" },
];
