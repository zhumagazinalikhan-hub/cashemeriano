insert into public.content_blocks (kind, title, subtitle, cta_text, cta_link, image_url, audience, visible, sort)
select * from (values
('splash', '{"ru":"Cashemeriano","kz":"Cashemeriano","en":"Cashemeriano"}'::jsonb, '{"ru":"Designed in Italy","kz":"Designed in Italy","en":"Designed in Italy"}'::jsonb, '{}'::jsonb, null, null, 'all', true, 0),
('hero', '{"ru":"Лето 2027","kz":"Жаз 2027","en":"Summer 2027"}', '{"ru":"Лён, мерино и кашемир","kz":"Зығыр, мерино және кашемир","en":"Linen, merino and cashmere"}', '{"ru":"Смотреть коллекцию","kz":"Коллекцияны көру","en":"Shop the collection"}', '/#shop', '/img/c1.jpg', 'all', true, 1),
('new_arrivals', '{"ru":"Новинки","kz":"Жаңа түсімдер","en":"New in"}', '{}', '{"ru":"Все новинки","kz":"Барлығы","en":"View all"}', '/#shop', null, 'all', true, 2),
('lookbook', '{"ru":"Образы","kz":"Образдар","en":"Looks"}', '{}', '{}', '/#looks', null, 'all', true, 3),
('b2b', '{"ru":"Оптовым партнёрам","kz":"Көтерме серіктестерге","en":"For wholesale partners"}', '{"ru":"Оптовые цены после проверки компании","kz":"Компания тексерілгеннен кейін көтерме бағалар","en":"Wholesale prices after company verification"}', '{"ru":"Стать партнёром","kz":"Серіктес болу","en":"Become a partner"}', '/#wholesale', null, 'b2b', false, 4)
) v where not exists (select 1 from public.content_blocks);

insert into public.pages (slug, title, body) values
('about', '{"ru":"О бренде","kz":"Бренд туралы","en":"About"}', '{}'),
('delivery', '{"ru":"Доставка и оплата","kz":"Жеткізу және төлем","en":"Delivery and payment"}', '{}'),
('returns', '{"ru":"Возврат и обмен","kz":"Қайтару және айырбастау","en":"Returns and exchanges"}', '{}'),
('faq', '{"ru":"Частые вопросы","kz":"Жиі қойылатын сұрақтар","en":"FAQ"}', '{}'),
('wholesale', '{"ru":"Условия опта","kz":"Көтерме шарттары","en":"Wholesale terms"}', '{}')
on conflict (slug) do nothing;
