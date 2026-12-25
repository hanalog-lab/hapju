# 합주곡 정해봐요 🎸

친구들끼리 합주할 곡을 올리고, 필요한 세션을 자유롭게 구성해 지원하는 간편한 웹앱입니다.

## 주요 기능
- **간편 로그인**: 이메일 인증 없이 `이름 + 비밀번호`만으로 멤버 등록 및 로그인
- **곡 추가 & 수정**: 곡 제목, 아티스트, **유튜브/음원 링크**, 한줄 메모 등록 및 수정
- **자유로운 세션 구성**: 기본 프리셋(`보컬, 기타1, 기타2, 베이스, 키보드, 드럼`)에서 세션을 빼거나 이름을 고치고, 원하는 만큼 세션 추가 가능
- **보컬 중복 지원 허용**: 한 곡에서 일반 악기 세션은 1인 1세션으로 제한되지만, **보컬(중복가능)** 세션은 다른 악기를 맡은 상태에서도 중복 지원 가능
- **모집중 / 합주 확정 전환**: 작성자가 모집을 마감해 확정 상태로 변경 가능

---

## 1. 로컬에서 먼저 실행해보기 (테스트 모드)

Supabase를 연결하지 않아도 로컬 브라우저 저장소(`localStorage`)로 바로 화면과 기능을 테스트할 수 있습니다.

```bash
npm install
npm run dev
```

브라우저에서 `http://localhost:5173` 으로 접속하면 됩니다.

---

## 2. 추가비용 0원으로 내 도메인에 띄우기 (Supabase + Vercel)

친구들과 실시간으로 데이터를 공유하려면 무료 DB(Supabase)와 무료 호스팅(Vercel)을 연결하면 됩니다. (신용카드 등록 불필요, 도메인 HTTPS 자동 적용)

### Step 1. 무료 DB 만들기 (Supabase)
1. [Supabase](https://supabase.com) 회원가입 후 **New Project** 생성 (리전은 `Northeast Asia (Seoul)` 추천)
2. 왼쪽 메뉴 **SQL Editor** → **New query** 클릭
3. 이 프로젝트의 [`supabase/schema.sql`](supabase/schema.sql) 내용을 전부 복사해 붙여넣고 **Run** 클릭
4. 왼쪽 메뉴 **Project Settings → API** 에서 아래 두 값을 복사해둡니다.
   - `Project URL` → `VITE_SUPABASE_URL`
   - `anon public` 키 → `VITE_SUPABASE_ANON_KEY`

*(로컬에서도 DB에 연결해 테스트하려면 `.env.example`을 복사해 `.env` 파일을 만들고 위 두 값을 넣으세요.)*

### Step 2. 무료 배포하기 (Vercel)
1. 이 폴더를 GitHub 저장소(Private/Public 모두 가능)에 올립니다.
2. [Vercel](https://vercel.com)에 GitHub 계정으로 로그인 → **Add New Project** → 해당 저장소 선택
3. **Environment Variables** 항목에 Step 1에서 복사한 2개 변수를 추가합니다.
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. **Deploy** 클릭 (약 1분 내 완료)

### Step 3. 사둔 도메인 연결하기
1. Vercel 프로젝트 대시보드 → **Settings → Domains**
2. 사두신 도메인 입력 (예: `band.mydomain.com` 또는 `mydomain.com`) → **Add**
3. 화면에 나오는 DNS 레코드(`A` 레코드 또는 `CNAME`)를 도메인 구매처(가비아, 후이즈, Cloudflare, Namecheap 등)의 DNS 관리 페이지에 그대로 입력합니다.
4. 몇 분 뒤 자동으로 HTTPS(SSL) 인증서까지 적용되어 도메인으로 접속할 수 있습니다!
