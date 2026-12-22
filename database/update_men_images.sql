-- Cập nhật ảnh mới cho 10 sản phẩm Thời trang nam (ID 1–10) từ CDN Aristino (cdn.hstatic.net)
USE `fashion_shop`;

UPDATE `products`
SET
  `thumbnail` = 'https://cdn.hstatic.net/products/200000887901/__3__4d15d60e037447e6aa01c2dde0027d49_422e27ab7f0e40e2819bd03110587ca4_57381d7a460d49aeabb38989945197cf.jpg',
  `images` = JSON_ARRAY(
    'https://cdn.hstatic.net/products/200000887901/__2__85232f98e6a74e6d811a5276395376b8_96898e9124ca4d8db4b590c7a1e2bf25_c634a807d73f433d9f5c87a2ec0791d8.jpg',
    'https://cdn.hstatic.net/products/200000887901/__4__d661c660e4a0432d966125b87340e8df_8ef26aefd0f44a31b0d2a4dabca3ab61_0ee85d1e37684d5085cc407831824d15.jpg'
  )
WHERE `id` = 1;

UPDATE `products`
SET
  `thumbnail` = 'https://cdn.hstatic.net/products/200000887901/-nam-aristino-slim-fit-als478s0h2__7__8b0ddbc63a404e9782d6f724e01a5a8f_175fb20557ec4c6b839055e167e3685d.jpg',
  `images` = JSON_ARRAY(
    'https://cdn.hstatic.net/products/200000887901/-nam-aristino-slim-fit-als478s0h2__8__01b396b133f6433b84a66569432d1792_447d22fec1684969a08bddb3ce00a11d.jpg',
    'https://cdn.hstatic.net/products/200000887901/-nam-aristino-slim-fit-als478s0h2__9__532b3df235a34b13b16d02141457cc17_5a80e88c774346d48fad6ef01166130b.jpg'
  )
WHERE `id` = 2;

UPDATE `products`
SET
  `thumbnail` = 'https://cdn.hstatic.net/products/200000887901/-nam-aristino-slim-fit-ajn002a0h0__7__6bd764babb7d4491884a148d4701d46e_5deb8dc66eb24de4a872a9e83a46919a.jpg',
  `images` = JSON_ARRAY(
    'https://cdn.hstatic.net/products/200000887901/-nam-aristino-slim-fit-ajn002a0h0__8__7a5872d552114bd9aaf5452705ae70fa_23aab0c76ab5423bad59bf83d9f7a4bc.jpg',
    'https://cdn.hstatic.net/products/200000887901/-nam-aristino-slim-fit-ajn002a0h0__9__d022f1b742c0442dac73518b1a16f5ab_3916351cc4c547e89e3d0f153b70b464.jpg'
  )
WHERE `id` = 3;

UPDATE `products`
SET
  `thumbnail` = 'https://cdn.hstatic.net/products/200000887901/ai__2__dc1a217349c34589a1a1ea31b2c20d66.jpg',
  `images` = JSON_ARRAY(
    'https://cdn.hstatic.net/products/200000887901/ai__3__3b4c07a1a9f2471a902dd65de460c074.jpg',
    'https://cdn.hstatic.net/products/200000887901/ai__1__ab494c90d10a4d82a8c03e7665bc4cec.jpg'
  )
WHERE `id` = 4;

UPDATE `products`
SET
  `thumbnail` = 'https://cdn.hstatic.net/products/200000887901/-nam-aristino-regular-aps615edp01__2__389d8d4e36164647bd066c41d690dbbc_049cee9cb5e34cb99c562ba1e6aa6988.jpg',
  `images` = JSON_ARRAY(
    'https://cdn.hstatic.net/products/200000887901/-nam-aristino-regular-aps615edp01__3__921b3d041bdd4c00ba2334a0f0675fa4_f113c85f68784b79a1f95a892d5627f6.jpg',
    'https://cdn.hstatic.net/products/200000887901/-nam-aristino-regular-aps615edp01__4__de8e28f244034a5494e97a1246e183ac_294655a35e8d4f7683df406901296b45.jpg'
  )
WHERE `id` = 5;

UPDATE `products`
SET
  `thumbnail` = 'https://cdn.hstatic.net/products/200000887901/dsc02798_d57c6b3e2b0a4f9b8c33cfb9b7cbaa29_92930b44326a4d44b19085b2044509fb.jpg',
  `images` = JSON_ARRAY(
    'https://cdn.hstatic.net/products/200000887901/dsc02794_5e1f9e99f70f405b96e9a83e9ae4a415_59e562150b07442081be1382b9deaf71.jpg',
    'https://cdn.hstatic.net/products/200000887901/dsc02800_2b4f0bbfc47d461abdb8be2e6d3e1894_e3f258ead35f4eb18dd0ced555d52795.jpg'
  )
WHERE `id` = 6;

UPDATE `products`
SET
  `thumbnail` = 'https://cdn.hstatic.net/products/200000887901/0b9a1900_1d7b3d2d504544f6a8a05213368b4d08_e50fbaa4f5a1444b8b155f4f016cb128.jpg',
  `images` = JSON_ARRAY(
    'https://cdn.hstatic.net/products/200000887901/0b9a1904_db1f47266c7b4abba2a68e6b00b78d31_88164af7ed8b4644bf866e17601790c6.jpg',
    'https://cdn.hstatic.net/products/200000887901/0b9a1906_d925a02168ad44fba3a6a0190046c18e_6407c8204a4c45619ce821899093821f.jpg'
  )
WHERE `id` = 7;

UPDATE `products`
SET
  `thumbnail` = 'https://cdn.hstatic.net/products/200000887901/1_133ba5977afd4f0383b5c300e9f9fd36_6a6005b674af4d509c8f7bd25c2d6bcc.jpg',
  `images` = JSON_ARRAY(
    'https://cdn.hstatic.net/products/200000887901/2_8502ca4986434be4af5fe983c6677f9f_b434a664b1bf42a2b6fdb05b990e1eec.jpg',
    'https://cdn.hstatic.net/products/200000887901/img_5774.1_2976c75b6d9b487c89f3d9b62fd6be59_9e4e2147628b45a49889e46b81feecc9.jpg'
  )
WHERE `id` = 8;

UPDATE `products`
SET
  `thumbnail` = 'https://cdn.hstatic.net/products/200000887901/0b9a7968_22fe521895b9455491a8ebcd74a9a06e.jpg',
  `images` = JSON_ARRAY(
    'https://cdn.hstatic.net/products/200000887901/0b9a7970_c33848eb0ba64946a6833896432af80e.jpg',
    'https://cdn.hstatic.net/products/200000887901/0b9a7971_4b0c635b2f9446e6a37367771c99b304.jpg'
  )
WHERE `id` = 9;

UPDATE `products`
SET
  `thumbnail` = 'https://cdn.hstatic.net/products/200000887901/istino_business_premio_1bz0120h0__12__d9ad9012560b4fc58b8635eee837a98f_e814a6b174f94ba6a1b0a3558ba195d2.jpg',
  `images` = JSON_ARRAY(
    'https://cdn.hstatic.net/products/200000887901/istino_business_premio_1bz0120h0__13__e54d6f5e8c8d4a66b145c5464df2447f_d81c59369adc440ca944d0766fa595ad.jpg',
    'https://cdn.hstatic.net/products/200000887901/istino_business_premio_1bz0120h0__14__31f71dd6021941dc80dcfda345bb71f9_71ae2a83262a43a892224b1d24987b0d.jpg'
  )
WHERE `id` = 10;
