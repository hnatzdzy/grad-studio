### 2026-12-10 23:38 — Hằng — Keep request-form focus and catalogue notices inside the large-text layout

Bạn sửa riêng hai finding F1/F2 được kiểm trên Express trong checks/customer-final-verification-20261210.md. Đây là CSS của Hằng, không cần sửa header hoặc source của Vy/Yến. Không triển khai lại O1/refresh/F5/expiry/#77/#86, không sửa checker hoặc scope nghiệp vụ.

## Baseline and preserved red evidence

- Đọc CODEX.md ở workspace cha và AGENTS.md. Branch hang/pa4-staff-gallery-api; HEAD trước các commit evidence/brief là **6b573f029ee933d2ba1fb1fbd08946b48f2a8f91**, source bằng published7d945ff. Brief phải được commit sau evidence đỏ rồi mới giao bạn; kiểm actualHEAD/baselineancestor/indexsạch/noMERGE_HEAD. Không reset/stash/checkout/merge, không agent khác. Giữ nguyên client/dist và hash đầu/cuối.
- Red evidence: checks/customer-final-verification/results/. Claude chạy decline70/70,pending-leave38/38,catalogue-3267/69, Nu18HTML0errors0warnings. Codex đối chiếu source/JSON/hash/ảnh và check, không rerunbrowser. HarnessSHA2565424aff79032fee405efc2116eb5df27900b95a8ece11c55df8b47654e5fc2fc, fixtureb9bfec03b88ee1071ea0b38814a4b1e103a31a658a9f953f7a8af35f59ca47c7. Giữ nguyên results/ và report cũ; output mới riêng.
- Published#84head7d945ff đang Draft/chờVy, CI652/652/gatesSUCCESS/PA4174/175onlybinary443FAIL. Lượt sửa mới chưa nằm trongCIđó; không claimCIcũkiểmCSSmới. Khôngpush/updatePR/comment hoặc mergeGitHub.

## Required CSS-only change

1. **F1: focus bị header che.** Trên /yeu-cau ở360px với Chromefontpref32px, Shift+Tab từ Gửi yêu cầu đưa checkbox Thuê áo cử nhân tới y160 trongkhiheader kếtthúc209. Mở rộng scroll-padding hoặc giải pháp CSS customer-scoped thích hợp cho form, không sửa public.css/sharedheader. Giữ rule .cu-chat đang có để không làm hỏng F5. Không setTimeout/focus cưỡng ép, thu nhỏ chữ hoặc dùng root-font/zoom giả để né lỗi.
2. **F2: fieldset dịch vụ tràn nội bộ.** Khi notice mới có mặt, fieldset215px chứa253pxcontent; callout/button lấnviền form dù document khôngscrollngang. Sửa track/min-size/wrapping trong **client/src/components/customer/customer.css**, ưu tiên selector scopedrequest. Có thể dùng minmax(0,1fr) hoặc wrapping nếu đúng computedlayout; không gán giả định giải pháp là đã pass trước khi đo. Không dùng overflowhidden/clip để giấu phần tràn, không !important/fixedlayoutwidth hoặc xóa/thay lời cảnhbáo.
3. Chỉ sửaCSS. Nếu thật cần JSX/JS thì báo lýdo và dừng phần đó, không tự mởscope. Giữ nguyên labels/semantics, POSTguard, explicitremoval, dynamiccatalogue lists, draft fields, focusheading/notice, O1sourceprecedence, view/session guards và server/contract/mock/seed. Stalethread-list observation làlimit đãghi, không thêmrealtime/polling.
4. Khi Tab/Shift+Tab hoặc focus chươngtrình, control/focusring/đầu dòng thôngbáo phải đọc được dướiheader. Với đoạnthôngbáo cao hơn vùngnhìn, cần cuộnđọc đầyđủ; không yêu cầu toàn đoạn nằm đồngthời trênmàn hình. Kiểm cả focus đầu note sau Bỏ… vì checkcentre cũ cóthểpassdù dòngđầu nằm dướiheader.

## Verification

- Dùng chính harness final-verification và fixture đã commit, giữ hai assertion đỏ và ýnghĩa geometry/occlusion/fieldsetoverflow. Không đổi viewport360×900/font32 hoặc bỏstop để xanh. Mọi assertion cũ phải còn; nếu thêmcheck/diffharness thì nêu rõcounts và nguyênnhân, không rewritebaseline.
- Chạy catalogue-32, decline và pending-leave tuần tự với freshseed, output **checks/customer-final-verification/results-after-form-css/** hoặc một thư mục riêng tương đương, không đè results/. Kỳvọng các177checks cũ đềuqua (70+38+69), báo sốthật nếu thêmcheck. Kiểm catalogue restore vẫn không tựtick extra, draft/state vàblockedPOSTgiữ.
- Kiểm layoutform có/khôngnotice ở360/768/1280 và16/32px, đặcbiệt Tab/Shift+Tab và focusnote firstline/controlvisibility. Bổ sung control16px nếu scenario hiện chỉ32px. Xem lại chat F5/decline matrix để chắc root scrollpadding mới không làmregression; không cần lặp toàn bộ O1/Admin/fullserver/PA3/PA4 cho CSS-only khi không cóconcernmới.
- Buildtemp ngoài repo; Express thật vàUI/click/key thật, APIharnesschỉGETinspection, fixtureschỉDBtest. Nu local cho HTMLstates mới, version/hash/manifests; giữ rawHTMLbytes/whitespace chínhxác. AX/CDP không phải manualscreenreader/Accessibilitypane/contrast.

## Environment and handover

- DB duy nhất127.0.0.1:55437/gradstudio_test,containergradstudio-hang-pg17-test. DừngExpress/mock/kiểmsessions trướcreset, khôngparallelreset/test, khôngdeployDB/gateway/SMTP/secret/tokenoutput. Tempbuild/uploads/profilesngoàirepo,giữdist99hash,cleanupđúngtài nguyên bạn tạo vàbáocontainerstate thật.
- Report mới **checks/customer-request-large-text-css-fix-20261210.md**: source/harness/treehash,commands/beforeaftercounts/red→green,geometry/screenshots,limitsmanualvàlỗiharnessnếucó. Khôngrewrite report/evidencecũ, chỉ datedUpdate khi cần.
- Bạn tựClaudeAIlogthực theo clockAsia/Saigon; Request chỉ brief này và commitchứabrief, ghi đúng ai chạy vsCodexreview/CIcũ. KhôngCodexAIlog/draft,rootlogs/brief/logs:build.
- Chạy npmruncheck/syntax/whitespace. **Dừng trước stage/commit/push**, bàn giao nhómCSSsource,harness/evidence/report,ClaudeAIlog vàEnglishmessagesASCII. Không nhờ Hằng tựchạycommit,khôngAIcoauthor/signoff. Nếu còn lỗi thì report, không claimform32acceptanceallgreen.
