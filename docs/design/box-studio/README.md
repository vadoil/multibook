# /box-media — белая студийная подача

Отдельная от магазина палитра проекта: белый фон, графит, красный цвет внутренней части коробки. Большая интерактивная сцена включена в первый экран; компактное управление оставлено рядом. Четыре бытовых фотографии заменены обработанными версиями с белым фоном и мягкой тенью. Оригиналы public/box-media/box-1.webp … box-4.webp сохранены; текстуры 3D-модели по-прежнему взяты с оригиналов.

Раздел типографий выделен графитовым фоном и крупной предметной фотографией. Форма заявки собрана в самостоятельную светлую панель. На телефоне краткое предложение видно до модели, две кнопки действий закреплены внизу, горизонтального переполнения нет. Размеры всех управляющих кнопок модели не меньше 44 px.

Фотографии — обработка фона исходного образца, не рекламный кейс изображённого бренда. Фон обработан встроенным imagegen (не CLI/API); результат сохраняется в public/box-media/studio/box-1.webp … box-4.webp. PNG-мастера находятся локально в output/imagegen/box-white/. Проверены форма футляра/лотка, видимые основные надписи и соответствие исходному образцу. Подпись на странице сообщает об обработке фона. Печать для рекламодателя согласуется отдельно.

Промпт (по одному вызову на каждый исходный снимок):

> Replace ONLY the household wooden table and room with a seamless pure white professional photography background and a soft realistic contact shadow. Preserve the photographed cardboard packaging itself: same quantity of pieces, exact camera angle and proportions, same black printed sleeve, red tray, die-cut notch, original printing, logos, Cyrillic and English text and QR code. Do not redesign, move or invent any part of the box. Remove the surrounding table, room and household setting. Keep the packaging visible with clean white margin. No additional text or objects.

Формы и их поля, цены, заказ, оплата, данные и серверные действия не менялись. Стоимость и охват не выдуманы. Заявка по-прежнему готовит письмо для ручной отправки.

Проверено: `npx tsc --noEmit`, `npm run build`, `npm run build:studio`, `git diff --check`. Native Playwright: 37 проверок, включая 375/820/1024/1366/1920, все 3 положения лотка, 360°, клавиатуру, native touch, точки, 4 фотографии, обе роли заявки без отправки, белый фон, загрузку фото, отсутствие ошибок и POST. Подробности в checks.json.

![Десктоп 1366](desktop-1366.webp)
![Телефон 375](mobile-375.webp)
![Предметная съёмка](studio-photo.webp)
![Типографиям](printers.webp)
