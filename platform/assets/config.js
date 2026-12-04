/* ============================================================================
   GROSS PASS — 브랜드·데이터 설정
   브랜드명/슬로건/로고 경로는 이 파일 상수만 바꾸면 전체 화면에 반영됩니다.
   Supabase 를 붙이려면 아래 URL·anon(public) 키를 채우세요. 비워 두면
   localStorage 데모 모드로 즉시 동작합니다. service_role 키는 절대 넣지 마세요.
   ========================================================================= */
window.GROSSPASS_CONFIG = {
  brand: {
    name: 'GROSS PASS',
    nameKo: '그로스패스',
    tagline: '체험단의 신청부터 방문·검수까지, 한 번에',
    company: 'GROSSKOREA',
    logo: 'assets/logo/logo-h-black-sm.png',
    themeColor: '#4F46E5'
  },
  supabase: {
    url: '',          // 예: https://xxxx.supabase.co
    anonKey: '',      // anon(public) 키만
    tables: {
      applications: 'gp_applications',
      inspections: 'gp_inspections',
      bookings: 'gp_bookings',
      decisions: 'gp_decisions'
    }
  },
  /* 데모(로컬) 저장 키 */
  storageKey: 'grosspass.v1'
};
