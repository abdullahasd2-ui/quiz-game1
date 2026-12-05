-- «شعارات»: the questions read «ماهذا الشعار السعودي؟»; the owner wants the word «السعودي» gone from them.
-- Only the whole word «السعودي» (not «السعودية») and the space before it; questions in the «شعارات» category,
-- and «الشعار السعودي» wherever else it was written.
UPDATE "questions"
SET "text" = btrim(regexp_replace("text", '\s*السعودي\M', '', 'g'))
WHERE "text" ~ 'السعودي\M'
  AND ("category_id" IN (SELECT "id" FROM "categories" WHERE btrim("name") = 'شعارات') OR "text" ~ 'الشعار\s+السعودي\M');
