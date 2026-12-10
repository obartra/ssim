<!-- i18n source=2904321ba85d -->

# SSIM.js 릴리스하기

CI는 읽기 전용이며 배포할 수 없습니다. 릴리스는 `.github/workflows/release.yml`을 거치며, 이 워크플로는 기본 브랜치에서 수동으로 디스패치할 때만 실행됩니다. 요청한 버전이 커밋된 버전과 일치하는지 확인하고, 프리릴리스를 `latest`로 보내는 것을 거부하며, [검증](Validation.md)의 모든 관문을 실행한 뒤 npm 신뢰할 수 있는 게시(trusted publishing)를 통해 출처 증명과 함께 배포합니다. 장기간 유효한 npm 토큰은 없습니다.

## 디스패치하기 전에

1. `package.json`의 버전과 그에 해당하는 변경 이력 항목을 커밋합니다.
2. 로컬 사전 점검을 실행합니다. 네트워크 요청을 하지 않으며 아무것도 배포하지 않습니다.

   ```sh
   RELEASE_VERSION=<version> RELEASE_TAG=latest npm run release:check
   npm pack --dry-run
   ```

3. 패킹된 파일 목록, 소스 맵, 타입 선언, 서드파티 고지를 검토합니다.
4. 입력이 바뀐 보고서를 다시 생성합니다. `npm run bundle:size`, `npm run benchmark:algorithms`, `npm run benchmark:libraries`, `npm run benchmark:accuracy`.

## 배포한 뒤

npm 페이지는 배포된 tarball의 README를 보여 주므로, README 변경 사항은 릴리스를 해야만 npm에 반영됩니다. README 이미지는 `master` 브랜치에서 불러오므로, 배포하기 전에 병합합니다.

## 최초 1회 설정

- GitHub의 `npm` 환경은 `master`로 제한되어 있습니다. 워크플로는 기본 브랜치에서 실행되는지도 확인하며, 버전과 배포 태그를 명시적으로 요구합니다.
- npm 신뢰할 수 있는 게시는 소유자 `obartra`, 저장소 `ssim`, 워크플로 `release.yml`, 환경 `npm`으로 구성되어 있습니다. npm 11.5.1 이상과 Node 22.14 이상이 필요하며, 로컬 검사가 CLI 버전을 확인합니다. [npm 신뢰할 수 있는 게시](https://docs.npmjs.com/trusted-publishers/)를 참고하세요.
- `.github/release-environment.json`의 선택적 검토자 템플릿은 `obartra`를 검토자로 추가하고 자기 검토를 허용합니다. 필수 검토자가 있으면, 디스패치된 릴리스는 검사와 배포를 실행하기 전에 승인을 기다립니다.
