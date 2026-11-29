# mock/public/catalogue/

The catalogue photos of [`docs/api/catalogue.md`](../../../docs/api/catalogue.md). This is the only copy: the mock answers `GET /catalogue/<name>.jpg` from this folder (`mock/catalogue.mjs`), and Vite forwards `/catalogue` to the mock in `server.proxy` and `preview.proxy`, so the root-relative URL in a catalogue answer loads the same file in `npm run dev`, `npx vite preview` and directly on `http://localhost:3001`. Only names that match `^[a-z0-9-]+\.jpg$` and exist here are served.

The files are copies of photos already used and licensed in PA#2 (`docs/pa2/PROTOTYPE.md`, *Image sources*), downloaded from Wikimedia Commons, resized there. None shows a recognisable face. Only public-domain and CC0 photos are used, because the catalogue answer has no field for an author credit; the PA#2 `service-class.jpg` (CC BY-SA 4.0) is left out for that reason.

| File | PA#2 file | Source | Author | Licence |
| --- | --- | --- | --- | --- |
| `studio.jpg` | `hero-studio.jpg` | [Photographic studio (Unsplash).jpg](https://commons.wikimedia.org/wiki/File:Photographic_studio_(Unsplash).jpg) | Alexander Dummer | CC0 1.0 |
| `mu-tot-nghiep.jpg` | `service-graduation.jpg` | [Academic Cap Worn by Charles Lindbergh … (page 7).jpg](https://commons.wikimedia.org/wiki/File:Academic_Cap_Worn_by_Charles_Lindbergh_When_Receiving_Honorary_Masters_Degree_from_Princeton_University_-_DPLA_-_aa7449aaa72af3f26d0d2963dd7423b8_(page_7).jpg) | Cotrell and Leonard (Albany, N.Y.) | Public domain |
| `may-anh.jpg` | `service-portrait.jpg` | [Black Sony camera (Unsplash).jpg](https://commons.wikimedia.org/wiki/File:Black_Sony_camera_(Unsplash).jpg) | Dennis Klein | CC0 1.0 |
| `bo-hoa.jpg` | `gallery-bouquet.jpg` | [Bridal bouquet (Unsplash).jpg](https://commons.wikimedia.org/wiki/File:Bridal_bouquet_(Unsplash).jpg) | Tamara Menzi | CC0 1.0 |
| `khuon-vien-truong.jpg` | `gallery-campus.jpg` | [Oxford college campus (Unsplash).jpg](https://commons.wikimedia.org/wiki/File:Oxford_college_campus_(Unsplash).jpg) | delfi de la Rua | CC0 1.0 |
