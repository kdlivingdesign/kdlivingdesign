-- Collect exact matches per field and language, including pages in Trash so a
-- later restore reflects the new coverage. The migration runner applies the
-- following statements together, leaving unpublished sections untouched.
CREATE TABLE _cms_0003_page_patches AS
WITH replacements(id, field, language, old_text, new_text) AS (
  VALUES
    ('home', 'title', 'en',
      'Furniture & built-ins in Khon Kaen',
      'Furniture & built-ins for Northern Thailand and Isan'),
    ('home', 'title', 'th',
      'เฟอร์นิเจอร์และบิวท์อิน ขอนแก่น',
      'เฟอร์นิเจอร์และบิวท์อินสำหรับภาคเหนือและอีสาน'),
    ('home', 'seoTitle', 'th',
      'เฟอร์นิเจอร์จากขอนแก่น เช็กค่าจัดส่งภาคเหนือและอีสาน',
      'เฟอร์นิเจอร์และงานบิวท์อินสำหรับภาคเหนือและอีสาน'),
    ('home', 'seoTitle', 'en',
      'Khon Kaen furniture | Check delivery to the North and Isan',
      'Furniture and custom built-ins for Northern Thailand and Isan'),
    ('about', 'intro', 'en',
      'We sell furniture through this website and our Facebook page. Our head office is in Bangkok. Khon Kaen city is our stock and distribution hub, with plans to expand delivery to northern and northeastern Thailand.',
      'We sell furniture through this website and our Facebook page. Our head office is in Bangkok. We serve Northern Thailand and Isan from our stock and distribution hub in Khon Kaen city.'),
    ('about', 'intro', 'th',
      'เราขายเฟอร์นิเจอร์ผ่านเว็บไซต์และเพจ Facebook สำนักงานใหญ่อยู่ที่กรุงเทพฯ ส่วนสินค้าอยู่ในตัวเมืองขอนแก่น เราใช้ขอนแก่นเป็นศูนย์กระจายสินค้าและมีแผนขยายการจัดส่งไปภาคเหนือและภาคอีสาน',
      'เราขายเฟอร์นิเจอร์ผ่านเว็บไซต์และเพจ Facebook สำนักงานใหญ่อยู่ที่กรุงเทพฯ ส่วนสินค้าอยู่ในตัวเมืองขอนแก่น ขอนแก่นเป็นศูนย์กระจายสินค้าของเราสำหรับภาคเหนือและอีสาน'),
    ('about', 'seoDescription', 'th',
      'KD Home Design มีสำนักงานใหญ่ที่กรุงเทพฯ สินค้าอยู่ในตัวเมืองขอนแก่น และมีแผนกระจายสินค้าจากขอนแก่นไปภาคเหนือและภาคอีสาน',
      'KD Home Design ให้บริการในภาคเหนือและอีสาน โดยมีศูนย์กระจายสินค้าอยู่ในตัวเมืองขอนแก่น และสำนักงานใหญ่ที่กรุงเทพฯ'),
    ('about', 'seoDescription', 'en',
      'KD Home Design has its head office in Bangkok and furniture stock in Khon Kaen city. We plan to distribute from Khon Kaen to northern and northeastern Thailand.',
      'KD Home Design serves Northern Thailand and Isan from its furniture hub in Khon Kaen city. Our head office is in Bangkok.'),
    ('products', 'seoTitle', 'th',
      'แคตตาล็อกเฟอร์นิเจอร์ QUANU ขอนแก่น พร้อมขนาดและราคา',
      'เฟอร์นิเจอร์ QUANU สำหรับภาคเหนือและอีสาน พร้อมขนาดและราคา'),
    ('products', 'seoTitle', 'en',
      'QUANU furniture catalog and prices in Khon Kaen',
      'QUANU furniture catalog and prices for Northern Thailand and Isan'),
    ('projects', 'seoTitle', 'th',
      'ตัวอย่างห้องและเฟอร์นิเจอร์บิวท์อินขอนแก่น',
      'ตัวอย่างห้องและงานบิวท์อินสำหรับภาคเหนือและอีสาน'),
    ('projects', 'seoTitle', 'en',
      'Room ideas and custom built-ins in Khon Kaen',
      'Room ideas and custom built-ins for Northern Thailand and Isan'),
    ('projects', 'seoDescription', 'th',
      'ดูตัวอย่างห้องนั่งเล่น ห้องอาหาร ห้องนอน และงานบิวท์อิน เลือกรูปที่ชอบเพื่อปรึกษางานบิวท์อินสำหรับบ้านในจังหวัดขอนแก่น',
      'ดูตัวอย่างห้องนั่งเล่น ห้องอาหาร ห้องนอน และงานบิวท์อิน เลือกรูปที่ชอบเพื่อปรึกษางานบิวท์อินสำหรับบ้านในภาคเหนือและอีสาน'),
    ('projects', 'seoDescription', 'en',
      'See living rooms, dining rooms and bedrooms from the KD Home Design gallery. Choose a photo to discuss built-ins for your home in Khon Kaen province.',
      'See living rooms, dining rooms and bedrooms from the KD Home Design gallery. Choose a photo to discuss built-ins for your home in Northern Thailand or Isan.'),
    ('contact', 'seoTitle', 'th',
      'ติดต่อสั่งเฟอร์นิเจอร์ขอนแก่นและแผนที่ชุมแพ',
      'ติดต่อสั่งเฟอร์นิเจอร์ในภาคเหนือและอีสาน และดูแผนที่ชุมแพ'),
    ('contact', 'seoTitle', 'en',
      'Order furniture from Khon Kaen or contact us in Chum Phae',
      'Order furniture in Northern Thailand and Isan | Chum Phae contact map')
), matched_fields AS (
  SELECT page.id, replacement.field,
         json_group_object(replacement.language, replacement.new_text) AS translations
  FROM cms_records AS page
  JOIN cms_sections AS section ON section.kind = page.kind
  JOIN replacements AS replacement ON replacement.id = page.id
  WHERE page.kind = 'pages'
    AND json_extract(page.data, '$.' || replacement.field || '.' || replacement.language)
          = replacement.old_text COLLATE BINARY
  GROUP BY page.id, replacement.field
)
SELECT id, json_group_object(field, json(translations)) AS patch
FROM matched_fields
GROUP BY id;
--> statement-breakpoint
UPDATE cms_records
SET data = json_patch(data, (
      SELECT patch FROM _cms_0003_page_patches WHERE id = cms_records.id
    )),
    version = version + 1
WHERE kind = 'pages' AND id IN (SELECT id FROM _cms_0003_page_patches);
--> statement-breakpoint
UPDATE cms_sections
SET revision = revision + 1, token = NULL
WHERE kind = 'pages' AND EXISTS (SELECT 1 FROM _cms_0003_page_patches);
--> statement-breakpoint
DROP TABLE _cms_0003_page_patches;