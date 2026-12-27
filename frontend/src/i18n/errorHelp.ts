import type { Locale } from '@/i18n/types';
import { useLocaleStore } from '@/i18n/localeStore';

export interface ErrorGuidance {
  title: string;
  summary: string;
  fix: string;
}

type LocalizedGuidance = Record<Locale, ErrorGuidance>;

export function getErrorHelpLabels(locale?: Locale): {
  fixLabel: string;
  technicalDetailLabel: string;
} {
  const active = locale ?? useLocaleStore.getState().locale;
  if (active === 'en') {
    return {
      fixLabel: 'How to fix',
      technicalDetailLabel: 'Technical detail',
    };
  }
  if (active === 'ru') {
    return {
      fixLabel: 'Как исправить',
      technicalDetailLabel: 'Технические детали',
    };
  }
  return {
    fixLabel: 'Necə həll etməli',
    technicalDetailLabel: 'Texniki detal',
  };
}

const ERROR_REGISTRY: Record<string, LocalizedGuidance> = {
  'VAL-SCHEMA-001': {
    az: {
      title: 'Konfiqurasiya sxeması oxunmadı',
      summary: 'Konfiqurasiya JSON formatı zədələnib və ya əsas bölmələrdən biri (modules, layout və s.) əskikdir.',
      fix: '"Xam JSON" rejimində JSON sintaksisini yoxlayın və ya "Nümunə Sxem Yüklə" düyməsi ilə təmiz şablon yükləyin.',
    },
    en: {
      title: 'Invalid configuration JSON structure',
      summary: 'The configuration JSON is malformed or missing required root sections (modules, layout, etc.).',
      fix: 'Validate JSON syntax in "Raw JSON" mode or click "Load Sample Schema" to restore a clean baseline.',
    },
    ru: {
      title: 'Некорректная структура JSON конфигурации',
      summary: 'JSON конфигурации поврежден или отсутствуют обязательные корневые разделы (modules, layout и т. д.).',
      fix: 'Проверьте синтаксис в режиме «Raw JSON» или нажмите «Загрузить пример схемы».',
    },
  },
  'VAL-SCHEMA-002': {
    az: {
      title: 'Dəstəklənməyən sxem versiyası',
      summary: 'Hazırkı platforma yalnız schemaVersion "1.0" formatını dəstəkləyir.',
      fix: '"Xam JSON" daxilində "schemaVersion": "1.0" olaraq düzəldin və yenidən yadda saxlayın.',
    },
    en: {
      title: 'Unsupported schema version',
      summary: 'The current platform only supports schemaVersion "1.0".',
      fix: 'Set "schemaVersion": "1.0" inside "Raw JSON" and save again.',
    },
    ru: {
      title: 'Неподдерживаемая версия схемы',
      summary: 'Текущая версия платформы поддерживает только совместимую версию schemaVersion.',
      fix: 'Установите корректное значение "schemaVersion" в «Raw JSON» и сохраните заново.',
    },
  },
  'VAL-MOD-001': {
    az: {
      title: 'Asılı modul söndürülüb',
      summary: 'Aktiv etdiyiniz bir modul başqa bir modulun açıq olmasını tələb edir (məsələn: Sifarişlər üçün Səbət, Filtr/Atributlar üçün Məhsullar açıq olmalıdır).',
      fix: 'Sol paneldə "Modul Açarları" bölməsindən tələb olunan əsas modulu (Məhsullar və ya Səbət) aktivləşdirin.',
    },
    en: {
      title: 'Required module dependency is disabled',
      summary: 'An enabled module depends on another module (e.g., Orders requires Cart; Filters/Attributes require Products).',
      fix: 'Enable the required parent module in the left "Module Toggles" panel.',
    },
    ru: {
      title: 'Зависимый модуль отключен',
      summary: 'Включенный модуль требует активации базового модуля (например, Заказы требуют Корзину; Фильтры/Атрибуты — Товары).',
      fix: 'Включите требуемый родительский модуль в левой панели «Переключатели модулей».',
    },
  },
  'VAL-MOD-002': {
    az: {
      title: 'Söndürülmüş modula aid widget var',
      summary: 'Modul açarlarından biri söndürülüb, lakin slotlarda həmin modula aid widget (Filtr, Axtarış və s.) hələ də qalıb.',
      fix: 'Ya sol paneldə uyğun modulu aktiv edin, ya da slotdakı həmin widget-i zibil qutusu ikonu ilə silin.',
    },
    en: {
      title: 'Widget references a disabled module',
      summary: 'A module is turned off, but one or more active widgets (Filter, Search, etc.) still rely on it.',
      fix: 'Either re-enable the module in the left panel or delete the referencing widget from its slot.',
    },
    ru: {
      title: 'Виджет ссылается на отключенный модуль',
      summary: 'Модуль выключен, но один или несколько активных виджетов (Фильтр, Поиск и т. д.) продолжают его использовать.',
      fix: 'Либо включите модуль в левой панели, либо удалите соответствующий виджет из слота.',
    },
  },
  'VAL-ATTR-001': {
    az: {
      title: 'Seçim siyahısı natamamdır',
      summary: 'Tipi "select" və ya "multi-select" olan atribut üçün ən azı 2 unikal seçim variantı daxil edilməlidir.',
      fix: 'Həmin atributu silib yenidən əlavə edin və vergüllə ayrılmış ən azı 2 fərqli seçim (məs: 8gb:8 GB, 16gb:16 GB) yazın.',
    },
    en: {
      title: 'Insufficient attribute options',
      summary: 'Attributes of type "select" or "multi-select" must define at least 2 unique options.',
      fix: 'Recreate the attribute with at least 2 distinct comma-separated options (e.g., 8gb:8 GB, 16gb:16 GB).',
    },
    ru: {
      title: 'Недостаточно вариантов выбора у атрибута',
      summary: 'Атрибуты типа «select» или «multi-select» должны содержать минимум 2 уникальных варианта.',
      fix: 'Пересоздайте атрибут, указав минимум 2 разных варианта через запятую (напр.: 8gb:8 GB, 16gb:16 GB).',
    },
  },
  'VAL-ATTR-002': {
    az: {
      title: 'Aralıq (range) sərhədləri səhvdir',
      summary: 'Rəqəmsal "range" atributu üçün minimum dəyər maksimumdan kiçik, addım (step) isə 0-dan böyük olmalıdır.',
      fix: 'Atributu silib Min < Max və Addım > 0 şərti ilə (məs: Min 0, Max 5000, Step 10) yenidən yaradın.',
    },
    en: {
      title: 'Invalid range attribute bounds',
      summary: 'A "range" attribute requires min < max and step > 0.',
      fix: 'Recreate the attribute ensuring Min < Max and Step > 0 (e.g., Min 0, Max 5000, Step 10).',
    },
    ru: {
      title: 'Некорректные границы диапазона (range)',
      summary: 'Для атрибута типа «range» требуется Мин < Макс и Шаг > 0.',
      fix: 'Пересоздайте атрибут с условием Мин < Макс и Шаг > 0 (напр.: Мин 0, Макс 5000, Шаг 10).',
    },
  },
  'VAL-ATTR-003': {
    az: {
      title: 'Təkrarlanan atribut açarı (key)',
      summary: 'Eyni texniki açara (key) malik iki atribut mövcuddur.',
      fix: 'Sol paneldəki "Fərdi Atributlar" siyahısından dublikat atributlardan birini silin və ya fərqli açarla yaradın.',
    },
    en: {
      title: 'Duplicate attribute key',
      summary: 'Two custom attributes share the exact same key.',
      fix: 'Remove one of the duplicate attributes from the left "Custom Attributes" panel or use a unique key.',
    },
    ru: {
      title: 'Дублирующийся ключ атрибута',
      summary: 'Два пользовательских атрибута имеют одинаковый ключ (key).',
      fix: 'Удалите дубликат из панели «Пользовательские атрибуты» или задайте уникальный ключ.',
    },
  },
  'VAL-ATTR-004': {
    az: {
      title: 'Atribut açarı və ya adı yanlışdır',
      summary: 'Atributun açarı (key) yalnız kiçik latın hərfləri, rəqəmlər və "_" simvolundan ibarət olmalı, görünən adı isə boş qalmamalıdır.',
      fix: 'Atributu "ram_gb", "olcu" kimi sadə açarla və aydın görünən adla yenidən yaradın.',
    },
    en: {
      title: 'Invalid attribute key or display name',
      summary: 'Attribute keys must match lowercase alphanumeric/underscore rules and have a non-empty display name.',
      fix: 'Recreate the attribute using a simple lowercase key like "ram_gb" and a clear display name.',
    },
    ru: {
      title: 'Неверный ключ или название атрибута',
      summary: 'Ключ должен состоять только из строчных латинских букв, цифр и «_», а отображаемое имя не должно быть пустым.',
      fix: 'Пересоздайте атрибут с простым ключом (напр. «ram_gb») и понятным названием.',
    },
  },
  'VAL-FLT-001': {
    az: {
      title: 'Filtr mövcud olmayan atributa bağlanıb',
      summary: 'Filtr widget-inin hədəf atributu nə sistem sahələrində (built_in:price / built_in:category), nə də "Fərdi Atributlar" siyahısında tapılmadı.',
      fix: 'Əvvəlcə sol paneldəki "+ Əlavə et" ilə həmin atributu yaradın və ya bu filtr widget-ini silib mövcud atributla yenisini əlavə edin.',
    },
    en: {
      title: 'Filter targets a missing attribute',
      summary: 'The filter widget references an attribute key not found in built-in fields or Custom Attributes.',
      fix: 'Create the missing attribute in the left panel first, or remove this filter and recreate it for an existing attribute.',
    },
    ru: {
      title: 'Фильтр привязан к несуществующему атрибуту',
      summary: 'Ключ целевого атрибута не найден ни среди встроенных полей, ни среди пользовательских атрибутов.',
      fix: 'Сначала создайте этот атрибут в левой панели или удалите фильтр и создайте его для существующего атрибута.',
    },
  },
  'VAL-FLT-002': {
    az: {
      title: 'Atribut filtrasiya üçün bağlanıb',
      summary: 'Filtr widget-inin bağlandığı atributda "filterable" xüsusiyyəti söndürülüb (false).',
      fix: '"Xam JSON" rejimində həmin atributun "filterable": true dəyərini açın və ya filtr widget-ini silin.',
    },
    en: {
      title: 'Target attribute is not filterable',
      summary: 'The referenced attribute has filterable set to false.',
      fix: 'Set "filterable": true on the attribute in "Raw JSON" mode or remove this filter widget.',
    },
    ru: {
      title: 'Атрибут недоступен для фильтрации',
      summary: 'У целевого атрибута отключено свойство «filterable» (false).',
      fix: 'Установите "filterable": true для атрибута в режиме «Raw JSON» или удалите этот виджет фильтра.',
    },
  },
  'VAL-FLT-003': {
    az: {
      title: 'Filtr növü atributun tipinə uyğun deyil',
      summary: 'Seçilmiş filtr görünüşü (məs: checkbox, dropdown, pill_select) hədəf atributun məlumat tipinə uyğun gəlmir. Məsələn, Qiymət (built_in:price / range) yalnız "range_slider" ilə işləyir.',
      fix: 'Bu filtr widget-ini zibil qutusu ikonu ilə silin. "+ Widget Əlavə Et" düyməsini sıxın, düzgün atributu seçin və sistemin təklif etdiyi uyğun filtr növünü (məs: qiymət üçün "range_slider", seçimlər üçün "checkbox" / "pill_select" / "dropdown") təyin edin.',
    },
    en: {
      title: 'Incompatible filterType for attribute dataType',
      summary: 'The selected filterType does not support the target attribute type (for example, numeric/range attributes like built_in:price only support "range_slider").',
      fix: 'Delete this filter widget, click "+ Add Widget", select the target attribute, and choose one of the auto-filtered compatible filter types.',
    },
    ru: {
      title: 'Тип фильтра несовместим с типом атрибута',
      summary: 'Выбранный тип отображения (filterType) не поддерживается типом атрибута (например, built_in:price и range поддерживают только «range_slider»).',
      fix: 'Удалите этот виджет фильтра, нажмите «Добавить виджет», выберите атрибут и подходящий тип фильтра.',
    },
  },
  'VAL-FLT-004': {
    az: {
      title: 'Rəng palitrası (color_swatch) HEX kodu əskikdir',
      summary: '"color_swatch" filtr növündə hədəf atributun hər bir seçimində (option) düzgün #RRGGBB formatında meta.hex dəyəri olmalıdır.',
      fix: '"Xam JSON" rejimində həmin atributun hər seçiminə "meta": { "hex": "#0A0A0B" } əlavə edin və ya filtr növünü "pill_select" / "checkbox" olaraq dəyişin.',
    },
    en: {
      title: 'Color swatch missing valid #RRGGBB hex metadata',
      summary: 'A filter with filterType "color_swatch" requires valid #RRGGBB meta.hex metadata on every option of the target attribute.',
      fix: 'Add "meta": { "hex": "#0A0A0B" } to each option in "Raw JSON", or switch the filterType to "pill_select" or "checkbox".',
    },
    ru: {
      title: 'Для палитры цветов (color_swatch) отсутствует HEX-код',
      summary: 'Виджет «color_swatch» требует корректный #RRGGBB в meta.hex для каждого варианта целевого атрибута.',
      fix: 'Добавьте "meta": { "hex": "#0A0A0B" } к каждому варианту в «Raw JSON» или смените тип на «pill_select» / «checkbox».',
    },
  },
  'VAL-SRC-001': {
    az: {
      title: 'Axtarış widget-inin hədəf atributu uyğun deyil',
      summary: 'Axtarış widget-inə yalnız axtarıla bilən (searchable) mətn/seçim atributları və ya daxili sahələr (title, sku, description) bağlana bilər. "built_in:price" rəqəmsal sahə olduğu üçün mətn axtarışında istifadə oluna bilməz.',
      fix: 'Xətalı axtarış widget-ini silin. "+ Widget Əlavə Et" -> "Axtarış Widget-i" seçərkən "built_in:price" əvəzinə ad/təsvir (built-in) və ya "Fərdi Atributlar"da yaratdığınız mətn/seçim atributunu seçin.',
    },
    en: {
      title: 'Invalid search widget target attribute',
      summary: 'Search widgets can only target existing searchable attributes or built-in text fields (not built_in:price), and require minChars >= 1.',
      fix: 'Delete this search widget and recreate it without built_in:price—use built-in text fields (title/sku/description) or a searchable custom attribute.',
    },
    ru: {
      title: 'Неверный целевой атрибут виджета поиска',
      summary: 'Поиск может использовать только текстовые/выборные поля с поддержкой поиска или встроенные текстовые поля (не built_in:price), и minChars >= 1.',
      fix: 'Удалите виджет поиска и пересоздайте его для встроенных полей (title/sku/description) или подходящего атрибута.',
    },
  },
  'VAL-LAY-001': {
    az: {
      title: 'Widget aktiv olmayan və ya uyğunsuz slotdadır',
      summary: 'Widget ya deaktiv edilmiş bir slota qoyulub, ya da həmin slot bu widget növünü (məs: header slotunda mürəkkəb filtr) dəstəkləmir.',
      fix: 'Slot başlığındakı "DEAKTİV" düyməsini sıxaraq slotu aktivləşdirin və ya widget-i "left_sidebar" / "top_bar" slotuna köçürün.',
    },
    en: {
      title: 'Widget placed in disabled or incompatible slot',
      summary: 'The target slot is either disabled or does not permit this widget type.',
      fix: 'Activate the slot in the studio canvas or move the widget to a compatible slot such as left_sidebar or top_bar.',
    },
    ru: {
      title: 'Виджет размещен в отключенном или неподходящем слоте',
      summary: 'Целевой слот отключен либо не поддерживает данный тип виджета.',
      fix: 'Активируйте слот в студии или переместите виджет в подходящий слот (например, left_sidebar или top_bar).',
    },
  },
  'VAL-LAY-002': {
    az: {
      title: 'Slotdakı widget limiti aşılıb',
      summary: 'Bu storefront slotunda icazə verilən maksimum widget sayından (maxWidgets) çox element yerləşdirilib.',
      fix: 'Artıq widget-lərdən birini kartın sağındakı siyahıdan başqa slota (məs: top_bar və ya left_sidebar) köçürün və ya birini silin.',
    },
    en: {
      title: 'Slot maximum widget limit exceeded',
      summary: 'This storefront slot contains more widgets than its configured maxWidgets limit allows.',
      fix: 'Move an extra widget to another slot using its slot dropdown or remove one widget.',
    },
    ru: {
      title: 'Превышен лимит виджетов в слоте',
      summary: 'В этом слоте размещено больше виджетов, чем допускает ограничение maxWidgets.',
      fix: 'Перенесите лишний виджет в другой слот через выпадающий список или удалите один из виджетов.',
    },
  },
  'VAL-LAY-003': {
    az: {
      title: 'Təkrar yerləşdirmə və ya başlıq limiti',
      summary: 'Eyni widget dublikat yerləşdirilib və ya yuxarı başlıq (header) menyu limiti aşılıb.',
      fix: 'Dublikat widget-i silin və ya əlavə elementləri "top_bar" / yan panellərə köçürün.',
    },
    en: {
      title: 'Duplicate placement or header limit exceeded',
      summary: 'A widget is duplicated or the header slot placement limit is exceeded.',
      fix: 'Remove the duplicate widget or relocate extra controls to top_bar or a sidebar slot.',
    },
    ru: {
      title: 'Дубликат размещения или лимит шапки превышен',
      summary: 'Виджет дублируется или превышен лимит элементов в слоте header.',
      fix: 'Удалите дублирующий виджет или перенесите лишние элементы в top_bar или боковую панель.',
    },
  },
  'VAL-LAY-004': {
    az: {
      title: 'Semantik düzən (layout) zonası və ya əsas blok qaydası pozulub',
      summary: 'Semantik zona parametri (məs: header hündürlüyü, PDP qalereya düzəni, yan panel mövqeyi, footer tonu/sütun sayı), blok sütun ölçüsü, hədd məbləği yanlışdır və ya tələb olunan əsas blok (məs: logo, cart_trigger, catalog_explorer, product_summary, buy_actions, cart_items_list, cart_summary_footer) aktiv deyil.',
      fix: 'Zona seçimlərini icazəli dəyərlərlə uyğunlaşdırın, blok ID-lərini boş qoymayın, sütun saylarını icazəli həddə saxlayın və tələb olunan əsas blokları aktivləşdirin.',
    },
    en: {
      title: 'Semantic layout zone or required core block is invalid',
      summary: 'A semantic zone option (header height, PDP gallery layout, sidebar position, footer tone/columns), block column span, or threshold is invalid, or a required core block (e.g., logo, cart_trigger, catalog_explorer, product_summary, buy_actions, cart_items_list, cart_summary_footer) is missing or disabled.',
      fix: 'Use allowed zone enum values, ensure every block has a non-empty id and valid responsive column counts, and keep required core blocks enabled.',
    },
    ru: {
      title: 'Нарушены правила семантической зоны или обязательных блоков',
      summary: 'Недопустимый параметр зоны (высота шапки, макет PDP, позиция сайдбара, тон/колонки футера), число колонок, порог или отключен обязательный базовый блок.',
      fix: 'Проверьте допустимые значения зон, непустые ID блоков и оставьте включенными обязательные базовые блоки.',
    },
  },
  'VAL-SAFE-001': {
    az: {
      title: 'Konfiqurasiya və ya kataloq təhlükəsizlik məhdudiyyəti',
      summary: 'Məhsullarda istifadə olunan atributun tipini dəyişmək, özünü və ya seçilmiş variantını silmək, aralıq (range) sərhədlərini mövcud məhsul dəyərlərindən daraltmaq olmaz. Həmçinin çatdırılma qiyməti/limiti 2 ondalıqdan çox ola bilməz və təhlükəsiz olmayan URL/HTML mətni qadağandır.',
      fix: 'Əvvəlcə məhsullardakı uyğun atribut dəyərlərini yeniləyin; çatdırılma qiymət və limitlərini mənfi olmayan, maksimum 2 ondalıq rəqəmlə yazın və ya etibarlı link/mətn daxil edin.',
    },
    en: {
      title: 'Safety or in-use integrity rule violated',
      summary: 'You cannot delete or change the data type of an in-use attribute, remove an option assigned to products, or narrow range bounds past existing product values. Shipping fees/thresholds also allow at most 2 decimals, and unsafe URLs or HTML/script markup are blocked.',
      fix: 'Update affected products before removing options or narrowing bounds, keep shipping prices/thresholds non-negative with at most 2 decimal places, and remove unsafe URLs or markup.',
    },
    ru: {
      title: 'Нарушено правило безопасности или целостности данных',
      summary: 'Нельзя удалить или сменить тип используемого в товарах атрибута, удалить выбранный вариант или сузить диапазон меньше значений товаров. Тарифы доставки допускают до 2 знаков, небезопасные URL и HTML заблокированы.',
      fix: 'Сначала обновите затронутые товары, проверьте стоимость доставки (≥ 0, до 2 знаков) и уберите небезопасные URL/теги.',
    },
  },
  'VAL-THM-001': {
    az: {
      title: 'Tema rəng kontrastı yetərsizdir (WCAG AA)',
      summary: 'Mətn və fon rəngləri arasındakı oxunaqlılıq nisbəti tələb olunan 4.5:1 həddindən aşağıdır (məs: onPrimary/primary və ya textPrimary/background/surface).',
      fix: '"Tema & Dizayn" bölməsində "Avtomatik Kontrast Düzəlt" düyməsini sıxın və ya daha tünd/açıq rəng seçin.',
    },
    en: {
      title: 'Insufficient theme contrast (WCAG AA)',
      summary: 'The contrast ratio between foreground and background theme colors is below the required 4.5:1 threshold (e.g., onPrimary/primary or textPrimary/background/surface).',
      fix: 'Open "Theme & Design" and click "Auto-fix Contrast" or pick a higher-contrast color pair.',
    },
    ru: {
      title: 'Недостаточный контраст темы (WCAG AA)',
      summary: 'Коэффициент контрастности между текстом и фоном ниже минимальных 4.5:1 (напр. onPrimary/primary или textPrimary/background/surface).',
      fix: 'Откройте «Тема и дизайн» и нажмите «Исправить контраст» либо выберите более контрастные цвета.',
    },
  },
  'VAL-THM-002': {
    az: {
      title: 'Yanlış tema HEX rəng formatı',
      summary: 'Tema palitrasında rəng dəyərlərindən biri boşdur və ya standart 6 simvollu #RRGGBB HEX formatında deyil.',
      fix: '"Tema & Dizayn" bölməsində bütün rəng sahələrinin #RRGGBB formatında (məs: #0A0A0B) olduğunu yoxlayın.',
    },
    en: {
      title: 'Invalid theme HEX color format',
      summary: 'One or more theme palette tokens are missing or not formatted as a 6-digit #RRGGBB hex color.',
      fix: 'Ensure every color token in "Theme & Design" uses a valid #RRGGBB value (e.g., #0A0A0B).',
    },
    ru: {
      title: 'Неверный формат HEX-цвета темы',
      summary: 'Один или несколько цветовых токенов отсутствуют или не соответствуют 6-значному формату #RRGGBB.',
      fix: 'Проверьте, что все цвета в «Тема и дизайн» заданы в формате #RRGGBB (например, #0A0A0B).',
    },
  },
  'VAL-THM-003': {
    az: {
      title: 'İcazə verilməyən şrift seçilib',
      summary: 'Konfiqurasiyada göstərilən şrift platformanın təsdiqlənmiş şrift siyahısında deyil.',
      fix: '"Tema & Dizayn" bölməsindən təsdiqlənmiş şrift cütlüklərindən və ya icazəli şrift siyahısından birini seçin.',
    },
    en: {
      title: 'Theme font is not allowed',
      summary: 'A configured font family is outside the platform’s curated font whitelist.',
      fix: 'Select a font pairing or individual font from the allowed list in "Theme & Design".',
    },
    ru: {
      title: 'Выбранный шрифт темы не разрешен',
      summary: 'Указанный шрифт не входит в утвержденный список шрифтов платформы.',
      fix: 'Выберите шрифтовую пару или шрифт из списка доступных в разделе «Тема и дизайн».',
    },
  },
  'VAL-THM-004': {
    az: {
      title: 'Yanlış tema komponent üslubu',
      summary: 'Kart üslubu, künc radiusu, şəkil nisbəti, düymə forması və ya nişan üslubu üçün dəstəklənməyən dəyər daxil edilib.',
      fix: '"Tema & Dizayn" bölməsində komponent seçimlərindən mövcud variantlardan birini seçin və ya hazır tema tətbiq edin.',
    },
    en: {
      title: 'Unsupported theme component style',
      summary: 'An invalid option was supplied for card style, corner radius, image ratio, button variant, or badge style.',
      fix: 'Pick a supported option under Global Component Controls in "Theme & Design" or apply a preset.',
    },
    ru: {
      title: 'Неподдерживаемый стиль компонента темы',
      summary: 'Указано недопустимое значение для стиля карточки, радиуса углов, пропорций фото, кнопки или бейджа.',
      fix: 'Выберите поддерживаемый вариант в «Глобальные стили компонентов» или примените готовый шаблон.',
    },
  },
  'Configuration.TenantSlugAlreadyExists': {
    az: {
      title: 'Bu mağaza URL-i (slug) artıq tutulub',
      summary: 'Daxil etdiyiniz slug ünvanı başqa bir mağaza tərəfindən istifadə olunur.',
      fix: 'Mağaza üçün fərqli bir unikal slug (məs: "texno-baku-2") yazın.',
    },
    en: {
      title: 'Store slug already exists',
      summary: 'Another storefront already uses this URL slug.',
      fix: 'Choose a different unique slug for your store (e.g., "tech-store-2").',
    },
    ru: {
      title: 'Этот URL (slug) магазина уже занят',
      summary: 'Другая витрина уже использует указанный URL-идентификатор.',
      fix: 'Укажите другой уникальный slug для магазина (например, «tech-store-2»).',
    },
  },
  'Configuration.TenantNotFound': {
    az: {
      title: 'Mağaza tapılmadı',
      summary: 'Seçilmiş mağaza mövcud deyil və ya silinib.',
      fix: '"Mağazalar" səhifəsinə qayıdıb mövcud mağazalardan birini seçin.',
    },
    en: {
      title: 'Store not found',
      summary: 'The requested store does not exist.',
      fix: 'Return to the Stores dashboard and select a valid store.',
    },
    ru: {
      title: 'Магазин не найден',
      summary: 'Запрошенный магазин не существует или был удален.',
      fix: 'Вернитесь в список магазинов и выберите существующую витрину.',
    },
  },
  'Configuration.TenantAccessDenied': {
    az: {
      title: 'Bu mağazaya giriş icazəniz yoxdur',
      summary: 'Hazırkı hesab bu mağazanın sahibi deyil.',
      fix: 'Mağazanın sahibi olan hesabla daxil olun və ya öz mağazanızı seçin.',
    },
    en: {
      title: 'Store access denied',
      summary: 'Your account does not own this store.',
      fix: 'Sign in with the store owner account or switch to one of your own stores.',
    },
    ru: {
      title: 'Доступ к магазину запрещен',
      summary: 'Ваш аккаунт не является владельцем этого магазина.',
      fix: 'Войдите под аккаунтом владельца или выберите один из своих магазинов.',
    },
  },
  'Configuration.ConfigVersionNotFound': {
    az: {
      title: 'Konfiqurasiya versiyası tapılmadı',
      summary: 'Seçilmiş konfiqurasiya versiyası bazada mövcud deyil.',
      fix: 'Səhifəni yeniləyin və sağ paneldən aktual versiyanı seçin.',
    },
    en: {
      title: 'Configuration version not found',
      summary: 'The requested configuration version does not exist.',
      fix: 'Refresh the page and pick an existing version from Version History.',
    },
    ru: {
      title: 'Версия конфигурации не найдена',
      summary: 'Выбранная версия конфигурации отсутствует в базе данных.',
      fix: 'Обновите страницу и выберите актуальную версию из истории версий.',
    },
  },
  'Configuration.ConfigVersionNotEditable': {
    az: {
      title: 'Bu versiya redaktəyə bağlıdır',
      summary: 'Yalnız "Qaralama" (Draft) statusundakı versiyalar dəyişdirilə bilər; yayımlanmış və ya arxivlənmiş versiyalar dəyişməzdir.',
      fix: '"Qaralama Saxla" düyməsini sıxın — sistem avtomatik olaraq yeni bir qaralama versiya yaradacaq.',
    },
    en: {
      title: 'Version is read-only',
      summary: 'Only Draft versions can be edited directly.',
      fix: 'Click "Save Draft" to create a fresh editable draft version.',
    },
    ru: {
      title: 'Версия доступна только для чтения',
      summary: 'Напрямую редактировать можно только версии со статусом «Черновик» (Draft).',
      fix: 'Нажмите «Сохранить черновик» — система создаст новую редактируемую версию.',
    },
  },
  'Configuration.ConfigVersionNotValidated': {
    az: {
      title: 'Yayımlamadan əvvəl yoxlama tələb olunur',
      summary: 'Konfiqurasiya "Yoxla" mərhələsindən xətasız keçmədən canlı yayımlana bilməz.',
      fix: 'Əvvəlcə sağ paneldəki bütün VAL-* xətalarını düzəldin, sonra "Yoxla" və ardından "Canlı Yayımla" düyməsini sıxın.',
    },
    en: {
      title: 'Configuration must pass validation before publishing',
      summary: 'A version cannot be published until it has passed all VAL-* checks.',
      fix: 'Resolve all VAL-* errors, click "Validate", and then click "Publish Live".',
    },
    ru: {
      title: 'Перед публикацией требуется проверка',
      summary: 'Конфигурация не может быть опубликована, пока не пройдет все проверки VAL-*.',
      fix: 'Исправьте ошибки VAL-*, нажмите «Проверить», а затем «Опубликовать».',
    },
  },
  'Configuration.PublishConflict': {
    az: {
      title: 'Yayımlama zamanı paralel dəyişiklik toqquşması',
      summary: 'Başqa bir yayımlama əməliyyatı paralel gedir və ya bu versiya eyni anda dəyişdirilib.',
      fix: 'Səhifəni yeniləyin, son versiya statusunu yoxlayın və yenidən yayımlayın.',
    },
    en: {
      title: 'Configuration publish conflict',
      summary: 'Another publish operation is already in progress or this version was modified concurrently.',
      fix: 'Reload the studio versions list to sync the latest state and retry publishing.',
    },
    ru: {
      title: 'Конфликт при публикации конфигурации',
      summary: 'Одновременно выполняется другая публикация или эта версия была изменена параллельно.',
      fix: 'Обновите список версий, проверьте статус и повторите публикацию.',
    },
  },
  'Configuration.NoActiveConfigPublished': {
    az: {
      title: 'Hələ yayımlanmış konfiqurasiya yoxdur',
      summary: 'Mağazanızın heç bir versiyası canlı yayıma (Published) buraxılmayıb.',
      fix: '"Konfiqurasiya Studiyası" bölməsinə keçib "Nümunə Sxem Yüklə" -> "Yoxla" -> "Canlı Yayımla" ardıcıllığını edin.',
    },
    en: {
      title: 'No published configuration active',
      summary: 'This store has no published configuration version yet.',
      fix: 'Open Configuration Studio, load or build a schema, Validate, and Publish Live.',
    },
    ru: {
      title: 'Нет активной опубликованной конфигурации',
      summary: 'Для этого магазина еще не опубликована ни одна версия конфигурации.',
      fix: 'Откройте Визуальную студию, загрузите или настройте схему, нажмите «Проверить» и «Опубликовать».',
    },
  },
  'Configuration.InvalidConfigJson': {
    az: {
      title: 'Konfiqurasiya JSON mətni etibarsızdır',
      summary: 'Göndərilən konfiqurasiya düzgün JSON formatında deyil.',
      fix: '"Xam JSON" redaktorunda dırnaq işarələri və vergülləri yoxlayın.',
    },
    en: {
      title: 'Invalid configuration JSON',
      summary: 'The submitted configuration string is not valid JSON.',
      fix: 'Check quotes, brackets, and commas in the Raw JSON editor.',
    },
    ru: {
      title: 'Некорректный JSON конфигурации',
      summary: 'Переданная конфигурация не является валидным JSON.',
      fix: 'Проверьте кавычки, скобки и запятые в редакторе «Raw JSON».',
    },
  },
  'Identity.EmailAlreadyExists': {
    az: {
      title: 'Bu e-poçt artıq qeydiyyatdadır',
      summary: 'Daxil etdiyiniz e-poçt ünvanı ilə sistemdə artıq istifadəçi mövcuddur.',
      fix: '"Daxil ol" səhifəsindən mövcud hesabla giriş edin və ya başqa e-poçt ünvanı istifadə edin.',
    },
    en: {
      title: 'Email already registered',
      summary: 'An account with this email address already exists.',
      fix: 'Sign in on the Login page or register with a different email address.',
    },
    ru: {
      title: 'Этот email уже зарегистрирован',
      summary: 'Пользователь с таким адресом электронной почты уже существует.',
      fix: 'Войдите в существующий аккаунт или используйте другой email для регистрации.',
    },
  },
  'Identity.InvalidCredentials': {
    az: {
      title: 'E-poçt və ya şifrə yanlışdır',
      summary: 'Daxil etdiyiniz giriş məlumatları uyğun gəlmədi.',
      fix: 'E-poçt ünvanını və şifrədə böyük/kiçik hərf (Caps Lock) rejimini yoxlayıb yenidən cəhd edin.',
    },
    en: {
      title: 'Invalid email or password',
      summary: 'The email or password you entered is incorrect.',
      fix: 'Verify your email spelling and Caps Lock state, then try again.',
    },
    ru: {
      title: 'Неверный email или пароль',
      summary: 'Введенные учетные данные не совпадают.',
      fix: 'Проверьте правильность email, раскладку и Caps Lock, затем попробуйте снова.',
    },
  },
  'Identity.UserSuspended': {
    az: {
      title: 'Hesab müvəqqəti dayandırılıb',
      summary: 'Bu istifadəçi hesabı aktiv deyil.',
      fix: 'Platforma administratoru ilə əlaqə saxlayın.',
    },
    en: {
      title: 'Account suspended',
      summary: 'This user account has been suspended.',
      fix: 'Contact your platform administrator to reactivate the account.',
    },
    ru: {
      title: 'Аккаунт приостановлен',
      summary: 'Эта учетная запись временно заблокирована.',
      fix: 'Обратитесь к администратору платформы для восстановления доступа.',
    },
  },
  'Identity.UserNotFound': {
    az: {
      title: 'İstifadəçi tapılmadı',
      summary: 'Hesab məlumatı sistemdə mövcud deyil.',
      fix: 'Yenidən daxil olun və ya yeni hesab yaradın.',
    },
    en: {
      title: 'User not found',
      summary: 'No matching user account exists.',
      fix: 'Sign in again or register a new account.',
    },
    ru: {
      title: 'Пользователь не найден',
      summary: 'Учетная запись не найдена в системе.',
      fix: 'Выполните вход снова или зарегистрируйте новый аккаунт.',
    },
  },
  'Identity.InvalidRefreshToken': {
    az: {
      title: 'Sessiya etibarsızdır',
      summary: 'Giriş sessiyanız yenilənə bilmədi.',
      fix: 'Çıxış edib e-poçt və şifrənizlə yenidən daxil olun.',
    },
    en: {
      title: 'Invalid session token',
      summary: 'Your session token could not be verified.',
      fix: 'Sign out and sign back in with your credentials.',
    },
    ru: {
      title: 'Недействительный токен сессии',
      summary: 'Не удалось подтвердить вашу текущую сессию.',
      fix: 'Выйдите и авторизуйтесь повторно с вашими учетными данными.',
    },
  },
  'Identity.RefreshTokenExpired': {
    az: {
      title: 'Sessiya müddəti bitib',
      summary: 'Təhlükəsizlik səbəbilə giriş sessiyanızın vaxtı başa çatıb.',
      fix: 'Yenidən daxil olun.',
    },
    en: {
      title: 'Session expired',
      summary: 'Your session has expired for security reasons.',
      fix: 'Please sign in again.',
    },
    ru: {
      title: 'Срок действия сессии истек',
      summary: 'В целях безопасности ваша сессия была завершена.',
      fix: 'Пожалуйста, войдите в систему повторно.',
    },
  },
  'Identity.RefreshTokenRevoked': {
    az: {
      title: 'Sessiya ləğv edilib',
      summary: 'Təhlükəsizlik tokeni əvvəlcədən ləğv olunub (şifrə dəyişikliyi və ya çıxış sonrası).',
      fix: 'Yenidən daxil olun.',
    },
    en: {
      title: 'Session revoked',
      summary: 'This session token was revoked.',
      fix: 'Please sign in again.',
    },
    ru: {
      title: 'Сессия отозвана',
      summary: 'Этот токен сессии был отозван (после выхода или смены пароля).',
      fix: 'Пожалуйста, выполните вход заново.',
    },
  },
  'Identity.ExternalProviderNotSupported': {
    az: {
      title: 'Xarici giriş provayderi dəstəklənmir',
      summary: 'Seçilən OAuth giriş növü hazırda aktiv deyil.',
      fix: 'Standart e-poçt və şifrə ilə girişdən istifadə edin.',
    },
    en: {
      title: 'External provider not supported',
      summary: 'The selected external login provider is not enabled.',
      fix: 'Use standard email and password authentication.',
    },
    ru: {
      title: 'Внешний провайдер входа не поддерживается',
      summary: 'Выбранный провайдер OAuth сейчас не активирован.',
      fix: 'Используйте стандартный вход по email и паролю.',
    },
  },
  'Identity.ExternalLoginAlreadyLinked': {
    az: {
      title: 'Xarici hesab artıq bağlanıb',
      summary: 'Bu OAuth hesabı başqa profilə bağlıdır.',
      fix: 'Əlaqəli hesabla daxil olun.',
    },
    en: {
      title: 'External login already linked',
      summary: 'This external account is already linked to another user.',
      fix: 'Sign in with the linked account.',
    },
    ru: {
      title: 'Внешний аккаунт уже привязан',
      summary: 'Этот аккаунт OAuth уже связан с другим профилем.',
      fix: 'Войдите с помощью привязанного аккаунта.',
    },
  },
  'Catalog.TenantNotFound': {
    az: {
      title: 'Kataloq üçün mağaza tapılmadı',
      summary: 'Seçilən mağaza kataloq xidmətində tapılmadı.',
      fix: '"Mağazalar" siyahısından düzgün mağazanı açın.',
    },
    en: {
      title: 'Catalog store not found',
      summary: 'The target store could not be found.',
      fix: 'Select a valid store from the Stores dashboard.',
    },
    ru: {
      title: 'Магазин в каталоге не найден',
      summary: 'Выбранный магазин не найден в сервисе каталога.',
      fix: 'Выберите действующий магазин в панели «Мои магазины».',
    },
  },
  'Catalog.TenantAccessDenied': {
    az: {
      title: 'Kataloqu dəyişmə icazəniz yoxdur',
      summary: 'Bu mağazanın məhsul və kateqoriyalarını redaktə etmək səlahiyyətiniz yoxdur.',
      fix: 'Mağaza sahibi hesabı ilə daxil olun.',
    },
    en: {
      title: 'Catalog access denied',
      summary: 'You do not have permission to edit this store catalog.',
      fix: 'Sign in as the store owner.',
    },
    ru: {
      title: 'Нет прав на изменение каталога',
      summary: 'У вас нет полномочий редактировать товары и категории этого магазина.',
      fix: 'Авторизуйтесь под аккаунтом владельца магазина.',
    },
  },
  'Catalog.CategoryNotFound': {
    az: {
      title: 'Kateqoriya tapılmadı',
      summary: 'Seçilmiş kateqoriya artıq mövcud deyil və ya silinib.',
      fix: 'Kateqoriyalar siyahısını yeniləyin və başqa kateqoriya seçin.',
    },
    en: {
      title: 'Category not found',
      summary: 'The requested category does not exist.',
      fix: 'Refresh the categories list and choose an existing category.',
    },
    ru: {
      title: 'Категория не найдена',
      summary: 'Указанная категория не существует или была удалена.',
      fix: 'Обновите список категорий и выберите существующую.',
    },
  },
  'Catalog.CategorySlugAlreadyExists': {
    az: {
      title: 'Bu kateqoriya slug-ı artıq var',
      summary: 'Eyni mağazada bu URL slug ilə başqa bir kateqoriya mövcuddur.',
      fix: 'Kateqoriya üçün fərqli bir slug (məs: "noutbuklar-pro") daxil edin.',
    },
    en: {
      title: 'Category slug already exists',
      summary: 'Another category in this store already uses this slug.',
      fix: 'Enter a unique slug for this category.',
    },
    ru: {
      title: 'Такой slug категории уже существует',
      summary: 'В этом магазине уже есть другая категория с таким URL slug.',
      fix: 'Задайте уникальный slug для этой категории.',
    },
  },
  'Catalog.CategoryParentNotFound': {
    az: {
      title: 'Üst kateqoriya tapılmadı',
      summary: 'Seçilən ana (parent) kateqoriya mövcud deyil.',
      fix: 'Mövcud bir üst kateqoriya seçin və ya "Yuxarı səviyyə (yoxdur)" olaraq saxlayın.',
    },
    en: {
      title: 'Parent category not found',
      summary: 'The selected parent category does not exist.',
      fix: 'Choose an existing parent category or leave it as top-level.',
    },
    ru: {
      title: 'Родительская категория не найдена',
      summary: 'Выбранная родительская категория не существует.',
      fix: 'Выберите существующую категорию или оставьте ее на верхнем уровне.',
    },
  },
  'Catalog.CategoryCycleDetected': {
    az: {
      title: 'Kateqoriya iyerarxiyasında dövr yarandı',
      summary: 'Bir kateqoriya özünü və ya öz alt-kateqoriyasını ana kateqoriya kimi seçə bilməz.',
      fix: 'Başqa bir üst kateqoriya seçin və ya üst kateqoriyanı boş buraxın.',
    },
    en: {
      title: 'Category hierarchy cycle detected',
      summary: 'A category cannot be placed under itself or one of its descendants.',
      fix: 'Select a different parent category or make it a root category.',
    },
    ru: {
      title: 'Циклическая зависимость в категориях',
      summary: 'Категорию нельзя поместить внутрь себя или своих подкатегорий.',
      fix: 'Выберите другую родительскую категорию или сделайте ее корневой.',
    },
  },
  'Catalog.AttributeKeyAlreadyExists': {
    az: {
      title: 'Bu atribut açarı artıq mövcuddur',
      summary: 'Kataloqda eyni texniki açara (key) malik atribut artıq yaradılıb.',
      fix: 'Fərqli bir açar adı yazın və ya mövcud atributu istifadə edin.',
    },
    en: {
      title: 'Attribute key already exists',
      summary: 'An attribute definition with this key already exists in the catalog.',
      fix: 'Use a different attribute key or update the existing definition.',
    },
    ru: {
      title: 'Такой ключ атрибута уже существует',
      summary: 'Атрибут с таким техническим ключом уже создан в каталоге.',
      fix: 'Используйте другой ключ атрибута или обновите существующий.',
    },
  },
  'Catalog.AttributeNotFound': {
    az: {
      title: 'Atribut tərifi tapılmadı',
      summary: 'Göstərilən atribut kataloqda mövcud deyil.',
      fix: 'Səhifəni yeniləyin və ya əvvəlcə atributu yaradın.',
    },
    en: {
      title: 'Attribute definition not found',
      summary: 'The requested attribute does not exist.',
      fix: 'Refresh or create the attribute definition first.',
    },
    ru: {
      title: 'Определение атрибута не найдено',
      summary: 'Запрошенный атрибут отсутствует в каталоге.',
      fix: 'Обновите страницу или сначала создайте атрибут.',
    },
  },
  'Catalog.ProductNotFound': {
    az: {
      title: 'Məhsul tapılmadı',
      summary: 'Axtarılan məhsul silinib və ya mövcud deyil.',
      fix: 'Məhsullar siyahısını yeniləyin.',
    },
    en: {
      title: 'Product not found',
      summary: 'The requested product no longer exists.',
      fix: 'Refresh the products list.',
    },
    ru: {
      title: 'Товар не найден',
      summary: 'Запрашиваемый товар удален или не существует.',
      fix: 'Обновите список товаров.',
    },
  },
  'Catalog.ProductSkuAlreadyExists': {
    az: {
      title: 'Bu SKU kodu artıq istifadə olunub',
      summary: 'Mağazanızda eyni SKU (stok kodu) ilə başqa məhsul mövcuddur.',
      fix: 'Məhsul üçün unikal yeni SKU kodu (məs: "SKU-1042") yazın.',
    },
    en: {
      title: 'Product SKU already exists',
      summary: 'Another product in this store already has this SKU.',
      fix: 'Enter a unique SKU for the product.',
    },
    ru: {
      title: 'Такой артикул (SKU) уже используется',
      summary: 'В этом магазине уже есть другой товар с таким SKU.',
      fix: 'Укажите уникальный артикул SKU для товара.',
    },
  },
  'Catalog.ProductSlugAlreadyExists': {
    az: {
      title: 'Bu məhsul URL-i (slug) artıq var',
      summary: 'Mağazanızda eyni slug ilə başqa bir məhsul mövcuddur.',
      fix: 'Məhsulun "Slug" sahəsini fərqli bir unikal adla yeniləyin.',
    },
    en: {
      title: 'Product slug already exists',
      summary: 'Another product in this store already uses this slug.',
      fix: 'Change the product slug to a unique value.',
    },
    ru: {
      title: 'Такой slug товара уже существует',
      summary: 'Другой товар в этом магазине уже использует этот URL slug.',
      fix: 'Измените slug товара на уникальное значение.',
    },
  },
  'Catalog.UnknownAttributeKey': {
    az: {
      title: 'Naməlum məhsul atributu',
      summary: 'Məhsula göndərilən atributlardan biri mağazanın atribut təriflərində tapılmadı.',
      fix: 'Əvvəlcə "Atributlar" bölməsində və ya Konfiqurasiya Studiyasında bu atributu təyin edib yayımlayın.',
    },
    en: {
      title: 'Unknown product attribute key',
      summary: 'One of the submitted product attributes is not defined for this store.',
      fix: 'Create the attribute definition first (or publish your studio schema) and retry.',
    },
    ru: {
      title: 'Неизвестный атрибут товара',
      summary: 'Один из переданных атрибутов не определен для данного магазина.',
      fix: 'Сначала создайте атрибут (или опубликуйте схему в студии) и повторите попытку.',
    },
  },
  'Catalog.RequiredAttributeMissing': {
    az: {
      title: 'Məcburi atribut dəyəri boşdur',
      summary: 'Mağazada məcburi (required) təyin edilmiş atributlardan biri doldurulmayıb.',
      fix: 'Məhsul formasında bütün məcburi atribut sahələrinə dəyər daxil edin.',
    },
    en: {
      title: 'Required attribute value missing',
      summary: 'A required store attribute was not provided for this product.',
      fix: 'Fill in values for all required attribute fields before saving.',
    },
    ru: {
      title: 'Не заполнено обязательное поле атрибута',
      summary: 'Для товара не указано значение обязательного атрибута магазина.',
      fix: 'Заполните все обязательные поля атрибутов перед сохранением.',
    },
  },
  'Catalog.InvalidAttributeValue': {
    az: {
      title: 'Atribut dəyəri tipə uyğun deyil',
      summary: 'Daxil edilən dəyər atributun tipinə (məs: range üçün rəqəm, select üçün icazəli variant) uyğun gəlmir.',
      fix: 'Rəqəmsal (range) atributlara yalnız rəqəm yazın, seçim atributlarında isə siyahıdakı dəyərlərdən birini seçin.',
    },
    en: {
      title: 'Invalid attribute value',
      summary: 'The entered value does not match the attribute data type or allowed options.',
      fix: 'Enter a valid numeric value for range attributes or a defined option for select attributes.',
    },
    ru: {
      title: 'Некорректное значение атрибута',
      summary: 'Введенное значение не соответствует типу данных или допустимым вариантам атрибута.',
      fix: 'Введите число для числовых атрибутов (range) или выберите вариант из списка.',
    },
  },
  'Discovery.StoreNotFound': {
    az: {
      title: 'Vitrin (Storefront) tapılmadı',
      summary: 'Göstərilən ünvanda mağaza mövcud deyil və ya deaktiv edilib.',
      fix: 'Mağaza linkindəki slug adını yoxlayın və ya Admin paneldən "Canlı Mağazaya Bax" ilə açın.',
    },
    en: {
      title: 'Storefront not found',
      summary: 'No active store exists at this address.',
      fix: 'Check the store URL slug or open it via "View Live Store" in Admin.',
    },
    ru: {
      title: 'Витрина не найдена',
      summary: 'По указанному адресу нет активного магазина.',
      fix: 'Проверьте slug магазина в URL или откройте его через «Открыть витрину» в админ-панели.',
    },
  },
  'Discovery.StoreConfigNotPublished': {
    az: {
      title: 'Mağaza hələ yayımlanmayıb',
      summary: 'Bu mağaza yaradılıb, amma Konfiqurasiya Studiyasında "Canlı Yayımla" edilməyib.',
      fix: 'Admin panel -> Konfiqurasiya Studiyası -> "Nümunə Sxem Yüklə" -> "Yoxla" -> "Canlı Yayımla" edin.',
    },
    en: {
      title: 'Storefront configuration not published',
      summary: 'This store has not published an active configuration yet.',
      fix: 'Open Configuration Studio, click Validate, and then click Publish Live.',
    },
    ru: {
      title: 'Конфигурация магазина еще не опубликована',
      summary: 'У этого магазина пока нет активной опубликованной конфигурации.',
      fix: 'Откройте Визуальную студию, нажмите «Проверить» и затем «Опубликовать».',
    },
  },
  'Discovery.FiltersModuleDisabled': {
    az: {
      title: 'Filtr modulu söndürülüb',
      summary: 'Bu mağazada filtrasiya modulu aktiv deyil.',
      fix: 'Konfiqurasiya Studiyasında "Filtr Widget-ləri" modulunu aktivləşdirib yenidən yayımlayın.',
    },
    en: {
      title: 'Filters module is disabled',
      summary: 'Filtering is turned off in this store configuration.',
      fix: 'Enable the Filters module in Configuration Studio and publish live.',
    },
    ru: {
      title: 'Модуль фильтров отключен',
      summary: 'Фильтрация отключена в конфигурации этого магазина.',
      fix: 'Включите модуль фильтров в Визуальной студии и опубликуйте изменения.',
    },
  },
  'Discovery.SearchModuleDisabled': {
    az: {
      title: 'Axtarış modulu söndürülüb',
      summary: 'Bu mağazada axtarış modulu aktiv deyil.',
      fix: 'Konfiqurasiya Studiyasında "Axtarış" modulunu aktivləşdirib yenidən yayımlayın.',
    },
    en: {
      title: 'Search module is disabled',
      summary: 'Search is turned off in this store configuration.',
      fix: 'Enable the Search module in Configuration Studio and publish live.',
    },
    ru: {
      title: 'Модуль поиска отключен',
      summary: 'Поиск отключен в конфигурации этого магазина.',
      fix: 'Включите модуль «Поиск» в Визуальной студии и опубликуйте изменения.',
    },
  },
  'Discovery.UnknownOrDisabledFilter': {
    az: {
      title: 'Filtr tapılmadı və ya söndürülüb',
      summary: 'Sorğulanan filtr bu mağazanın yayımlanmış konfiqurasiyasında mövcud deyil.',
      fix: 'Vitrin səhifəsini yeniləyin (yeni konfiqurasiya yayımlanıbsa filtrlər yenilənəcək).',
    },
    en: {
      title: 'Filter not found or disabled',
      summary: 'The requested filter does not exist in the active store configuration.',
      fix: 'Reload the storefront to sync with the latest published filters.',
    },
    ru: {
      title: 'Фильтр не найден или отключен',
      summary: 'Запрошенный фильтр отсутствует в опубликованной конфигурации магазина.',
      fix: 'Обновите страницу витрины для синхронизации с актуальными фильтрами.',
    },
  },
  'Discovery.UnknownOrDisabledSearch': {
    az: {
      title: 'Axtarış bloku tapılmadı',
      summary: 'İstifadə edilən axtarış widget-i yayımlanmış konfiqurasiyada aktiv deyil.',
      fix: 'Səhifəni yeniləyin və ya Konfiqurasiya Studiyasında axtarış widget-ini yoxlayın.',
    },
    en: {
      title: 'Search widget not found or disabled',
      summary: 'The search widget is not enabled in the published configuration.',
      fix: 'Refresh the storefront or inspect search widgets in Configuration Studio.',
    },
    ru: {
      title: 'Виджет поиска не найден или отключен',
      summary: 'Этот виджет поиска не активен в опубликованной конфигурации.',
      fix: 'Обновите витрину или проверьте виджеты поиска в Визуальной студии.',
    },
  },
  'Discovery.SearchTermTooShort': {
    az: {
      title: 'Axtarış mətni çox qısadır',
      summary: 'Axtarış widget-i üçün tələb olunan minimum simvol sayından az hərf daxil edilib.',
      fix: 'Ən azı 2-3 hərf yazaraq axtarış edin.',
    },
    en: {
      title: 'Search query is too short',
      summary: 'Your search term is shorter than the minimum character requirement.',
      fix: 'Enter at least 2–3 characters and try searching again.',
    },
    ru: {
      title: 'Поисковый запрос слишком короткий',
      summary: 'Введено меньше символов, чем требуется виджетом поиска.',
      fix: 'Введите минимум 2–3 символа и повторите поиск.',
    },
  },
  'Discovery.InvalidFilterValue': {
    az: {
      title: 'Filtr dəyəri yanlışdır',
      summary: 'Seçilən filtr parametri uyğun formatda deyil (məsələn: Min qiymət Max-dan böyük ola bilməz).',
      fix: 'Filtr sahələrini təmizləyib düzgün aralıq və ya seçim daxil edin.',
    },
    en: {
      title: 'Invalid filter value',
      summary: 'One of the applied filter values has an invalid format or range.',
      fix: 'Reset filters and enter valid range bounds or options.',
    },
    ru: {
      title: 'Некорректное значение фильтра',
      summary: 'Одно из выбранных значений фильтра имеет неверный формат или диапазон.',
      fix: 'Сбросьте фильтры и укажите корректные границы или варианты.',
    },
  },
  'Discovery.InvalidSortOption': {
    az: {
      title: 'Yanlış sıralama seçimi',
      summary: 'Seçilən sıralama növü mağaza tərəfindən dəstəklənmir.',
      fix: 'Sıralama siyahısından standart ("Ən yenilər", "Qiymət artan" və s.) variant seçin.',
    },
    en: {
      title: 'Invalid sort option',
      summary: 'The requested sort option is not supported.',
      fix: 'Pick a standard option from the sort dropdown.',
    },
    ru: {
      title: 'Неверный вариант сортировки',
      summary: 'Указанный способ сортировки не поддерживается магазином.',
      fix: 'Выберите один из стандартных вариантов в списке сортировки.',
    },
  },
  'Orders.TenantNotFound': {
    az: {
      title: 'Sifariş üçün mağaza tapılmadı',
      summary: 'Göstərilən mağaza mövcud deyil.',
      fix: 'Mağaza ünvanını yoxlayın.',
    },
    en: {
      title: 'Store not found for orders',
      summary: 'The target store was not found.',
      fix: 'Verify the store URL and try again.',
    },
    ru: {
      title: 'Магазин для заказов не найден',
      summary: 'Указанный магазин не существует.',
      fix: 'Проверьте адрес магазина и повторите попытку.',
    },
  },
  'Orders.TenantAccessDenied': {
    az: {
      title: 'Sifarişlərə baxma icazəniz yoxdur',
      summary: 'Bu mağazanın sifarişlərini idarə etmək səlahiyyətiniz yoxdur.',
      fix: 'Mağazanın sahibi olan hesabla daxil olun.',
    },
    en: {
      title: 'Orders access denied',
      summary: 'You do not have permission to manage orders for this store.',
      fix: 'Sign in with the store owner account.',
    },
    ru: {
      title: 'Нет доступа к заказам',
      summary: 'У вас нет прав на управление заказами этого магазина.',
      fix: 'Войдите под аккаунтом владельца магазина.',
    },
  },
  'Orders.CartModuleDisabled': {
    az: {
      title: 'Səbət modulu söndürülüb',
      summary: 'Bu mağaza hazırda səbət funksiyasını deaktiv edib.',
      fix: 'Mağaza sahibi Konfiqurasiya Studiyasında "Səbət" modulunu aktivləşdirib yayımlamalıdır.',
    },
    en: {
      title: 'Cart module is disabled',
      summary: 'Shopping cart functionality is turned off for this store.',
      fix: 'Enable the Cart module in Configuration Studio and publish live.',
    },
    ru: {
      title: 'Модуль корзины отключен',
      summary: 'Функция корзины выключена в настройках этого магазина.',
      fix: 'Включите модуль «Корзина» в Визуальной студии и опубликуйте изменения.',
    },
  },
  'Orders.OrdersModuleDisabled': {
    az: {
      title: 'Sifariş qəbulu modulu söndürülüb',
      summary: 'Bu mağaza hazırda yeni sifariş qəbulunu deaktiv edib.',
      fix: 'Konfiqurasiya Studiyasında "Sifarişlər" modulunu aktivləşdirib yayımlayın.',
    },
    en: {
      title: 'Orders module is disabled',
      summary: 'Order placement is disabled in this store configuration.',
      fix: 'Enable the Orders module in Configuration Studio and publish live.',
    },
    ru: {
      title: 'Модуль заказов отключен',
      summary: 'Оформление заказов отключено в конфигурации этого магазина.',
      fix: 'Включите модуль «Заказы» в Визуальной студии и опубликуйте изменения.',
    },
  },
  'Orders.CartNotFound': {
    az: {
      title: 'Səbət tapılmadı',
      summary: 'Səbət sessiyanız boşdur və ya vaxtı bitib.',
      fix: 'Məhsul səhifəsindən istədiyiniz məhsulu yenidən səbətə əlavə edin.',
    },
    en: {
      title: 'Cart not found',
      summary: 'Your shopping cart session is empty or expired.',
      fix: 'Add a product to your cart from the storefront.',
    },
    ru: {
      title: 'Корзина не найдена',
      summary: 'Сессия вашей корзины пуста или истекла.',
      fix: 'Добавьте нужный товар в корзину со страницы витрины.',
    },
  },
  'Orders.CartEmpty': {
    az: {
      title: 'Səbətiniz boşdur',
      summary: 'Sifarişi tamamlamaq üçün səbətdə ən azı bir məhsul olmalıdır.',
      fix: 'Mağazaya qayıdıb səbətə məhsul əlavə edin.',
    },
    en: {
      title: 'Your cart is empty',
      summary: 'You need at least one item in your cart to place an order.',
      fix: 'Return to the storefront and add a product to your cart.',
    },
    ru: {
      title: 'Ваша корзина пуста',
      summary: 'Для оформления заказа в корзине должен быть хотя бы один товар.',
      fix: 'Вернитесь на витрину и добавьте товар в корзину.',
    },
  },
  'Orders.CartItemNotFound': {
    az: {
      title: 'Məhsul səbətdə tapılmadı',
      summary: 'Yeniləmək istədiyiniz məhsul artıq səbətdən çıxarılıb.',
      fix: 'Səbət səhifəsini yeniləyin.',
    },
    en: {
      title: 'Cart item not found',
      summary: 'This item is no longer in your cart.',
      fix: 'Refresh your cart view.',
    },
    ru: {
      title: 'Товар не найден в корзине',
      summary: 'Позиция, которую вы пытаетесь обновить, уже удалена из корзины.',
      fix: 'Обновите страницу корзины.',
    },
  },
  'Orders.ProductNotFoundOrInactive': {
    az: {
      title: 'Məhsul satışda deyil',
      summary: 'Bu məhsul ya silinib, ya da statusu "Aktiv" deyil (Qaralama/Arxiv vəziyyətindədir).',
      fix: 'Admin paneldə "Məhsullar" bölməsində məhsulun statusunu "Aktiv" edin.',
    },
    en: {
      title: 'Product unavailable or inactive',
      summary: 'This product does not exist or is not marked Active.',
      fix: 'Set the product status to Active in Admin -> Products.',
    },
    ru: {
      title: 'Товар недоступен или неактивен',
      summary: 'Товар удален или не имеет статус «Активен» (находится в черновике/архиве).',
      fix: 'Установите статус товара «Активен» в разделе Админ -> Товары.',
    },
  },
  'Orders.InsufficientStock': {
    az: {
      title: 'Anbarda kifayət qədər stok yoxdur',
      summary: 'İstənilən say mağazanın mövcud anbar qalığından çoxdur.',
      fix: 'Məhsulun sayını azaldın və ya Admin paneldə -> Məhsullar bölməsində stok sayını artırın.',
    },
    en: {
      title: 'Insufficient stock',
      summary: 'The requested quantity exceeds available inventory.',
      fix: 'Reduce the item quantity or increase stock in Admin -> Products.',
    },
    ru: {
      title: 'Недостаточно товара на складе',
      summary: 'Запрашиваемое количество превышает доступный остаток.',
      fix: 'Уменьшите количество или увеличьте остаток в разделе Админ -> Товары.',
    },
  },
  'Orders.CurrencyMismatch': {
    az: {
      title: 'Valyuta uyğunsuzluğu',
      summary: 'Səbətdəki məhsulların valyutası mağaza valyutası ilə fərqlənir.',
      fix: 'Səbəti təmizləyib məhsulları yenidən əlavə edin.',
    },
    en: {
      title: 'Currency mismatch',
      summary: 'Cart item currencies do not match.',
      fix: 'Clear your cart and re-add the items.',
    },
    ru: {
      title: 'Несовпадение валют',
      summary: 'Валюта товаров в корзине не совпадает с валютой магазина.',
      fix: 'Очистите корзину и добавьте товары заново.',
    },
  },
  'Orders.OrderNotFound': {
    az: {
      title: 'Sifariş tapılmadı',
      summary: 'Daxil edilən sifariş nömrəsi və ya telefon nömrəsi üzrə qeyd tapılmadı.',
      fix: 'Sifariş nömrəsini (məs: HPS-...) və sifariş zamanı yazdığınız telefon nömrəsini dəqiq yoxlayın.',
    },
    en: {
      title: 'Order not found',
      summary: 'No order matched the entered order number and phone number.',
      fix: 'Double-check your order number (e.g., HPS-...) and checkout phone number.',
    },
    ru: {
      title: 'Заказ не найден',
      summary: 'Не найдено заказов по указанному номеру заказа и телефону.',
      fix: 'Проверьте номер заказа (например, HPS-...) и телефон, указанный при оформлении.',
    },
  },
  'Orders.InvalidOrderStatusTransition': {
    az: {
      title: 'Bu status keçidinə icazə verilmir',
      summary: 'Tamamlanmış və ya ləğv edilmiş sifarişin statusunu geri qaytarmaq olmaz.',
      fix: 'Yalnız "Gözləyir" -> "Təsdiqləndi" -> "Tamamlandı" və ya "Ləğv edildi" ardıcıllığı ilə dəyişin.',
    },
    en: {
      title: 'Invalid order status transition',
      summary: 'This status change violates the order lifecycle rules.',
      fix: 'Follow valid transitions: Pending -> Confirmed -> Completed or Cancelled.',
    },
    ru: {
      title: 'Недопустимая смена статуса заказа',
      summary: 'Завершенный или отмененный заказ нельзя перевести в предыдущий статус.',
      fix: 'Используйте допустимую последовательность: В ожидании -> Подтвержден -> Завершен или Отменен.',
    },
  },
  'Orders.OrderConcurrencyConflict': {
    az: {
      title: 'Sifariş paralel olaraq dəyişdirilib',
      summary: 'Bu sifarişin statusu başqa sessiya və ya istifadəçi tərəfindən eyni anda yenilənib.',
      fix: 'Sifarişin son statusunu yeniləyib (səhifəni təzələyib) əməliyyatı təkrarlayın.',
    },
    en: {
      title: 'Order modified concurrently',
      summary: 'This order was updated by another request at the same time.',
      fix: 'Reload the order to see its latest status before trying again.',
    },
    ru: {
      title: 'Заказ изменен параллельно',
      summary: 'Статус заказа был одновременно обновлен другим запросом или пользователем.',
      fix: 'Обновите страницу, чтобы увидеть актуальный статус заказа, и повторите действие.',
    },
  },
  'Orders.CheckoutConcurrencyConflict': {
    az: {
      title: 'Sifariş rəsmiləşdirmə toqquşması',
      summary: 'Bu səbət artıq başqa sorğu ilə rəsmiləşdirilir və ya sifarişə çevrilib.',
      fix: 'Sifarişlər tarixçəsini yoxlayın və ya səbəti yeniləyib təkrar cəhd edin.',
    },
    en: {
      title: 'Checkout concurrency conflict',
      summary: 'This cart is already being checked out or has already been converted into an order.',
      fix: 'Check your order confirmation or refresh the cart before retrying.',
    },
    ru: {
      title: 'Конфликт при оформлении заказа',
      summary: 'Эта корзина уже оформляется или была преобразована в заказ другим запросом.',
      fix: 'Проверьте список заказов или обновите корзину перед повторной попыткой.',
    },
  },
  'Orders.NoShippingMethodsConfigured': {
    az: {
      title: 'Aktiv çatdırılma tarifi konfiqurasiya olunmayıb',
      summary: 'Mağazada "Çatdırılma" modulu aktivdir, lakin heç bir aktiv çatdırılma üsulu əlavə edilməyib.',
      fix: 'Konfiqurasiya Studiyası -> Çatdırılma & Dəstək bölməsində ən azı bir aktiv çatdırılma tarifi əlavə edib canlı yayımlayın.',
    },
    en: {
      title: 'No active shipping methods configured',
      summary: 'Shipping is enabled for this store, but no active shipping methods are configured.',
      fix: 'Add and enable at least one shipping method in Configuration Studio -> Shipping & Support, then publish live.',
    },
    ru: {
      title: 'Нет активных способов доставки',
      summary: 'Модуль доставки включен, но не добавлен ни один активный тариф доставки.',
      fix: 'Добавьте и включите хотя бы один способ доставки в Студии -> Доставка и поддержка, затем опубликуйте.',
    },
  },
  'Orders.VariantsModuleDisabled': {
    az: {
      title: 'Məhsul variantları modulu söndürülüb',
      summary: 'Bu mağazada məhsul variantları (ölçü, rəng və s.) funksiyası aktiv deyil.',
      fix: 'Konfiqurasiya Studiyasında "Məhsul Variantları" modulunu aktivləşdirib canlı yayımlayın.',
    },
    en: {
      title: 'Variants module is disabled',
      summary: 'Product variants are turned off in this store configuration.',
      fix: 'Enable the Product Variants module in Configuration Studio and publish live.',
    },
    ru: {
      title: 'Модуль вариантов товара отключен',
      summary: 'Варианты товаров (размер, цвет и т. д.) отключены в настройках магазина.',
      fix: 'Включите модуль «Варианты товаров» в Визуальной студии и опубликуйте изменения.',
    },
  },
  'Orders.ShippingModuleDisabled': {
    az: {
      title: 'Çatdırılma modulu söndürülüb',
      summary: 'Bu mağazada çatdırılma tarifləri modulu aktiv deyil.',
      fix: 'Konfiqurasiya Studiyasında "Çatdırılma" modulunu aktivləşdirib canlı yayımlayın.',
    },
    en: {
      title: 'Shipping module is disabled',
      summary: 'Shipping methods are turned off in this store configuration.',
      fix: 'Enable the Shipping module in Configuration Studio and publish live.',
    },
    ru: {
      title: 'Модуль доставки отключен',
      summary: 'Тарифы доставки отключены в конфигурации этого магазина.',
      fix: 'Включите модуль «Способы доставки» в Визуальной студии и опубликуйте изменения.',
    },
  },
  'Catalog.BrandNotFound': {
    az: {
      title: 'Brend tapılmadı',
      summary: 'Seçilmiş brend kataloqda mövcud deyil və ya silinib.',
      fix: 'Brendlər siyahısını yeniləyin və mövcud brend seçin.',
    },
    en: {
      title: 'Brand not found',
      summary: 'The requested brand does not exist or has been deleted.',
      fix: 'Refresh the brands list and select a valid brand.',
    },
    ru: {
      title: 'Бренд не найден',
      summary: 'Выбранный бренд отсутствует в каталоге или был удален.',
      fix: 'Обновите список брендов и выберите существующий.',
    },
  },
  'Catalog.BrandSlugAlreadyExists': {
    az: {
      title: 'Bu brend slug-ı artıq mövcuddur',
      summary: 'Eyni mağazada bu URL slug ilə başqa bir brend artıq qeydiyyatdadır.',
      fix: 'Brend üçün fərqli və unikal slug (məs: "apple-pro") daxil edin.',
    },
    en: {
      title: 'Brand slug already exists',
      summary: 'Another brand in this store already uses this URL slug.',
      fix: 'Enter a unique slug for the brand (e.g., "apple-pro").',
    },
    ru: {
      title: 'Такой slug бренда уже существует',
      summary: 'В этом магазине уже зарегистрирован другой бренд с таким URL slug.',
      fix: 'Введите уникальный slug для бренда (например, «apple-pro»).',
    },
  },
  'Orders.CouponsModuleDisabled': {
    az: {
      title: 'Kuponlar modulu söndürülüb',
      summary: 'Bu mağazada promo kod və endirim kuponları funksiyası aktiv deyil.',
      fix: 'Admin Studiyada "Kuponlar & Endirimlər" modulunu aktivləşdirib konfiqurasiyanı canlı yayımlayın.',
    },
    en: {
      title: 'Coupons module is disabled',
      summary: 'Promo codes and discount coupons are turned off for this store.',
      fix: 'Enable the Coupons & Discounts module in Configuration Studio and publish live.',
    },
    ru: {
      title: 'Модуль купонов отключен',
      summary: 'Промокоды и купоны на скидку отключены в настройках этого магазина.',
      fix: 'Включите модуль «Купоны и скидки» в Визуальной студии и опубликуйте изменения.',
    },
  },
  'Orders.CouponNotFound': {
    az: {
      title: 'Promo kod tapılmadı',
      summary: 'Daxil edilən kupon kodu mövcud deyil.',
      fix: 'Kodu düzgün yazdığınızdan əmin olun (böyük hərflərlə) və ya başqa promo kod sınayın.',
    },
    en: {
      title: 'Coupon not found',
      summary: 'No coupon matches the entered promo code.',
      fix: 'Verify the code spelling and try again.',
    },
    ru: {
      title: 'Промокод не найден',
      summary: 'Введенный код купона не существует.',
      fix: 'Проверьте правильность написания кода и попробуйте снова.',
    },
  },
  'Orders.CouponCodeAlreadyExists': {
    az: {
      title: 'Bu kupon kodu artıq var',
      summary: 'Mağazanızda eyni kodla başqa bir endirim kuponu mövcuddur.',
      fix: 'Fərqli və unikal promo kod (məs: "YAY25") yazın.',
    },
    en: {
      title: 'Coupon code already exists',
      summary: 'Another coupon in this store already uses this promo code.',
      fix: 'Enter a unique promo code (e.g., "SUMMER25").',
    },
    ru: {
      title: 'Такой код купона уже существует',
      summary: 'В магазине уже создан другой купон с этим промокодом.',
      fix: 'Введите уникальный промокод (например, «SUMMER25»).',
    },
  },
  'Orders.CouponInactive': {
    az: {
      title: 'Kupon hazırda aktiv deyil',
      summary: 'Bu promo kod mağaza tərəfindən deaktiv edilib.',
      fix: 'Başqa aktiv kupon istifadə edin və ya Admin paneldə kuponu aktivləşdirin.',
    },
    en: {
      title: 'Coupon is inactive',
      summary: 'This promo code has been deactivated by the store.',
      fix: 'Use another active promo code or re-enable this coupon in Admin -> Coupons.',
    },
    ru: {
      title: 'Купон неактивен',
      summary: 'Этот промокод был отключен магазином.',
      fix: 'Используйте другой активный промокод или включите его в Админ -> Купоны.',
    },
  },
  'Orders.CouponExpired': {
    az: {
      title: 'Kuponun istifadə müddəti bitib',
      summary: 'Bu promo kodun son istifadə tarixi artıq keçib.',
      fix: 'Aktiv müddətli başqa promo kod daxil edin.',
    },
    en: {
      title: 'Coupon has expired',
      summary: 'The expiration date for this promo code has already passed.',
      fix: 'Use a valid promo code that has not expired.',
    },
    ru: {
      title: 'Срок действия купона истек',
      summary: 'Срок использования данного промокода уже закончился.',
      fix: 'Введите действующий промокод с актуальным сроком.',
    },
  },
  'Orders.CouponUsageLimitReached': {
    az: {
      title: 'Kuponun istifadə limiti dolub',
      summary: 'Bu promo kod maksimum icazə verilən sayda istifadə olunub.',
      fix: 'Başqa promo kod sınayın və ya Admin paneldən yeni kupon yaradın.',
    },
    en: {
      title: 'Coupon usage limit reached',
      summary: 'This promo code has reached its maximum redemption count.',
      fix: 'Try a different promo code or create a new coupon in Admin.',
    },
    ru: {
      title: 'Лимит использований купона исчерпан',
      summary: 'Этот промокод уже использован максимально разрешенное количество раз.',
      fix: 'Попробуйте другой промокод или создайте новый купон в админ-панели.',
    },
  },
  'Orders.CouponMinOrderNotMet': {
    az: {
      title: 'Minimum sifariş məbləğinə çatılmayıb',
      summary: 'Bu kuponu tətbiq etmək üçün səbətin ara cəmi tələb olunan minimum məbləğdən azdır.',
      fix: 'Səbətinizə əlavə məhsul artırın və promo kodu yenidən tətbiq edin.',
    },
    en: {
      title: 'Minimum order amount not met',
      summary: 'Your cart subtotal is below the minimum spend required for this coupon.',
      fix: 'Add more items to your cart to meet the minimum threshold and reapply.',
    },
    ru: {
      title: 'Не достигнута минимальная сумма заказа',
      summary: 'Сумма товаров в корзине меньше минимального порога для применения купона.',
      fix: 'Добавьте еще товаров в корзину и примените промокод заново.',
    },
  },
  'Orders.InvalidShippingMethod': {
    az: {
      title: 'Çatdırılma tarifi etibarsızdır',
      summary: 'Seçilən çatdırılma üsulu mağazanın yayımlanmış konfiqurasiyasında tapılmadı və ya söndürülüb.',
      fix: 'Səhifəni yeniləyib aktiv çatdırılma tariflərindən birini seçin.',
    },
    en: {
      title: 'Invalid shipping method',
      summary: 'The selected shipping method is disabled or missing from the published store config.',
      fix: 'Refresh the checkout page and select an active shipping method.',
    },
    ru: {
      title: 'Неверный способ доставки',
      summary: 'Выбранный тариф доставки отключен или отсутствует в опубликованной конфигурации.',
      fix: 'Обновите страницу оформления и выберите активный способ доставки.',
    },
  },
  'Catalog.VariantNotFound': {
    az: {
      title: 'Məhsul variantı tapılmadı',
      summary: 'Seçilmiş məhsul variantı silinib və ya artıq mövcud deyil.',
      fix: 'Məhsul səhifəsini yeniləyin və mövcud variantlardan birini seçin.',
    },
    en: {
      title: 'Product variant not found',
      summary: 'The requested product variant no longer exists.',
      fix: 'Refresh the product view and choose an active variant.',
    },
    ru: {
      title: 'Вариант товара не найден',
      summary: 'Выбранный вариант товара удален или больше не существует.',
      fix: 'Обновите страницу товара и выберите доступный вариант.',
    },
  },
  'Catalog.VariantSkuAlreadyExists': {
    az: {
      title: 'Bu variant SKU kodu artıq istifadə olunub',
      summary: 'Mağazada eyni SKU kodu ilə başqa məhsul və ya variant mövcuddur.',
      fix: 'Variant üçün unikal SKU kodu (məs: "PRO-16-512") daxil edin.',
    },
    en: {
      title: 'Variant SKU already exists',
      summary: 'Another product or variant in this store already uses this SKU.',
      fix: 'Enter a unique SKU code for this variant.',
    },
    ru: {
      title: 'Такой SKU варианта уже используется',
      summary: 'В этом магазине уже есть товар или вариант с таким артикулом SKU.',
      fix: 'Укажите уникальный код SKU для этого варианта.',
    },
  },
  'Orders.CustomersModuleDisabled': {
    az: {
      title: 'Müştəri hesabları modulu söndürülüb',
      summary: 'Bu mağazada müştəri qeydiyyatı və kabinet funksiyası aktiv deyil.',
      fix: 'Admin Studiyada "Müştəri Hesabları" modulunu aktivləşdirib konfiqurasiyanı canlı yayımlayın.',
    },
    en: {
      title: 'Customer accounts module is disabled',
      summary: 'Customer registration and account portal are turned off for this store.',
      fix: 'Enable the Customer Accounts module in Configuration Studio and publish live.',
    },
    ru: {
      title: 'Модуль аккаунтов покупателей отключен',
      summary: 'Регистрация и личный кабинет покупателя отключены в настройках магазина.',
      fix: 'Включите модуль «Аккаунты покупателей» в Визуальной студии и опубликуйте изменения.',
    },
  },
  'Orders.CustomerEmailAlreadyExists': {
    az: {
      title: 'Bu e-poçt ilə müştəri artıq var',
      summary: 'Bu mağazada göstərilən e-poçt ünvanı ilə artıq qeydiyyat mövcuddur.',
      fix: '"Daxil Ol" bölməsindən mövcud hesabınızla giriş edin və ya başqa e-poçt istifadə edin.',
    },
    en: {
      title: 'Customer email already registered',
      summary: 'An account with this email address already exists in this store.',
      fix: 'Sign in with your existing account or register using another email.',
    },
    ru: {
      title: 'Покупатель с таким email уже существует',
      summary: 'В этом магазине уже есть аккаунт с указанным адресом электронной почты.',
      fix: 'Войдите в существующий аккаунт или используйте другой email.',
    },
  },
  'Orders.CustomerInvalidCredentials': {
    az: {
      title: 'Müştəri e-poçtu və ya şifrəsi yanlışdır',
      summary: 'Daxil etdiyiniz e-poçt və ya şifrə məlumatları uyğun gəlmədi.',
      fix: 'E-poçt ünvanını və şifrəni diqqətlə yoxlayıb yenidən cəhd edin.',
    },
    en: {
      title: 'Invalid customer credentials',
      summary: 'The email or password you entered is incorrect.',
      fix: 'Double-check your email and password, then try signing in again.',
    },
    ru: {
      title: 'Неверный email или пароль покупателя',
      summary: 'Введенный адрес почты или пароль неверны.',
      fix: 'Проверьте правильность email и пароля и повторите вход.',
    },
  },
  'Orders.CustomerSessionInvalid': {
    az: {
      title: 'Müştəri sessiyası etibarsızdır',
      summary: 'Alıcı hesab sessiyanızın müddəti bitib və ya etibarsızdır.',
      fix: 'Hesabdan çıxıb yenidən "Daxil Ol" edin.',
    },
    en: {
      title: 'Customer session is invalid',
      summary: 'Your shopper session token has expired or is no longer valid.',
      fix: 'Sign out and sign back in to your customer account.',
    },
    ru: {
      title: 'Сессия покупателя недействительна',
      summary: 'Токен вашей покупательской сессии истек или недействителен.',
      fix: 'Выйдите из аккаунта и авторизуйтесь повторно.',
    },
  },
  HTTP_400: {
    az: {
      title: 'Göndərilən məlumatlar natamamdır',
      summary: 'Formadakı bəzi sahələr serverin tələb etdiyi qaydalara uyğun gəlmədi.',
      fix: 'Bütün vacib sahələrin düzgün doldurulduğundan əmin olub yenidən cəhd edin.',
    },
    en: {
      title: 'Invalid request data',
      summary: 'One or more submitted fields failed validation.',
      fix: 'Check all required inputs and try submitting again.',
    },
    ru: {
      title: 'Некорректные данные запроса',
      summary: 'Некоторые поля формы не соответствуют требованиям сервера.',
      fix: 'Проверьте заполнение всех обязательных полей и попробуйте снова.',
    },
  },
  HTTP_401: {
    az: {
      title: 'Giriş tələb olunur',
      summary: 'Sessiyanız bitib və ya hesabınıza daxil olmamısınız.',
      fix: '"Daxil ol" səhifəsindən hesabınıza yenidən giriş edin.',
    },
    en: {
      title: 'Authentication required',
      summary: 'Your session has expired or you are signed out.',
      fix: 'Sign in again on the Login page.',
    },
    ru: {
      title: 'Требуется авторизация',
      summary: 'Ваша сессия истекла или вы не вошли в систему.',
      fix: 'Выполните вход снова на странице авторизации.',
    },
  },
  HTTP_403: {
    az: {
      title: 'İcazə verilmədi',
      summary: 'Bu əməliyyatı yerinə yetirmək üçün səlahiyyətiniz yoxdur.',
      fix: 'Uyğun səlahiyyətli hesabla daxil olduğunuzu yoxlayın.',
    },
    en: {
      title: 'Access forbidden',
      summary: 'You do not have permission to perform this action.',
      fix: 'Ensure you are signed in with the owner account.',
    },
    ru: {
      title: 'Доступ запрещен',
      summary: 'У вас недостаточно прав для выполнения этого действия.',
      fix: 'Убедитесь, что вы вошли под аккаунтом с необходимыми правами.',
    },
  },
  HTTP_404: {
    az: {
      title: 'Məlumat tapılmadı',
      summary: 'Sorğulanan resurs serverdə mövcud deyil.',
      fix: 'Səhifəni yeniləyin və ya ünvanı yoxlayın.',
    },
    en: {
      title: 'Resource not found',
      summary: 'The requested resource could not be found.',
      fix: 'Refresh the page or verify the address.',
    },
    ru: {
      title: 'Ресурс не найден',
      summary: 'Запрашиваемый ресурс отсутствует на сервере.',
      fix: 'Обновите страницу или проверьте правильность адреса.',
    },
  },
  HTTP_409: {
    az: {
      title: 'Məlumat toqquşması',
      summary: 'Daxil edilən unikal dəyər (slug, SKU və ya ad) artıq mövcuddur.',
      fix: 'Fərqli bir unikal ad, slug və ya kod yazın.',
    },
    en: {
      title: 'Conflict detected',
      summary: 'A record with the same unique identifier already exists.',
      fix: 'Use a different unique slug, SKU, or name.',
    },
    ru: {
      title: 'Обнаружен конфликт данных',
      summary: 'Запись с таким уникальным идентификатором (slug, SKU или именем) уже существует.',
      fix: 'Укажите другой уникальный slug, артикул или название.',
    },
  },
  HTTP_422: {
    az: {
      title: 'Məntiqi yoxlama xətası',
      summary: 'Göndərilən məlumat biznes qaydalarına uyğun deyil.',
      fix: 'Göstərilən texniki detala əsasən müvafiq sahəni düzəldin.',
    },
    en: {
      title: 'Validation rule failed',
      summary: 'The submitted data violates a domain rule.',
      fix: 'Review the error details and update the conflicting field.',
    },
    ru: {
      title: 'Ошибка бизнес-валидации',
      summary: 'Переданные данные нарушают бизнес-правила системы.',
      fix: 'Изучите технические детали и исправьте соответствующее поле.',
    },
  },
  HTTP_429: {
    az: {
      title: 'Çox sayda sorğu göndərildi',
      summary: 'Qısa müddətdə limitdən artıq əməliyyat etdiniz.',
      fix: 'Bir neçə saniyə gözləyib yenidən cəhd edin.',
    },
    en: {
      title: 'Too many requests',
      summary: 'Rate limit exceeded for repeated requests.',
      fix: 'Wait a few seconds before trying again.',
    },
    ru: {
      title: 'Слишком много запросов',
      summary: 'Превышен лимит частоты запросов за короткое время.',
      fix: 'Подождите несколько секунд и повторите попытку.',
    },
  },
  'Ai.EngineUnavailable': {
    az: {
      title: 'Memar müvəqqəti əlçatan deyil',
      summary: 'AI köməkçisinə hazırda qoşulmaq mümkün olmadı.',
      fix: 'Bir neçə saniyə sonra yenidən cəhd edin.',
    },
    en: {
      title: 'Memar is temporarily unavailable',
      summary: 'Could not reach the assistant right now.',
      fix: 'Please try again in a few seconds.',
    },
    ru: {
      title: 'Мемар временно недоступен',
      summary: 'Сейчас не удалось связаться с ассистентом.',
      fix: 'Пожалуйста, попробуйте ещё раз через несколько секунд.',
    },
  },
  'Ai.RateLimited': {
    az: {
      title: 'Sorğu limiti müvəqqəti doldu',
      summary: 'Qısa müddətdə çox sayda sorğu göndərildi.',
      fix: 'Bir dəqiqə gözləyib yenidən cəhd edin.',
    },
    en: {
      title: 'Too many requests',
      summary: 'The request limit has been reached temporarily.',
      fix: 'Please wait a moment and try again.',
    },
    ru: {
      title: 'Слишком много запросов',
      summary: 'Временно достигнут лимит запросов.',
      fix: 'Подождите немного и попробуйте снова.',
    },
  },
  'Ai.Overloaded': {
    az: {
      title: 'Memar hazırda yüklüdür',
      summary: 'Köməkçi yüksək yüklənmə səbəbilə sorğunu indi emal edə bilmədi.',
      fix: 'Bir neçə saniyə sonra yenidən cəhd edin.',
    },
    en: {
      title: 'Memar is currently busy',
      summary: 'The assistant is handling high demand right now.',
      fix: 'Please try again in a few seconds.',
    },
    ru: {
      title: 'Мемар сейчас перегружен',
      summary: 'Ассистент испытывает высокую нагрузку и не смог обработать запрос.',
      fix: 'Пожалуйста, попробуйте ещё раз через несколько секунд.',
    },
  },
  'Ai.EngineInvalidResponse': {
    az: {
      title: 'Cavab hazırlana bilmədi',
      summary: 'Memar gözlənilməz cavab aldı.',
      fix: 'İstəyinizi bir az daha qısa yazıb yenidən cəhd edin.',
    },
    en: {
      title: 'Could not prepare a response',
      summary: 'Memar received an unexpected response.',
      fix: 'Try rephrasing your request slightly and send again.',
    },
    ru: {
      title: 'Не удалось подготовить ответ',
      summary: 'Мемар получил неожиданный ответ.',
      fix: 'Попробуйте немного переформулировать запрос и отправить снова.',
    },
  },
  'Ai.ValidationFailedAfterRepair': {
    az: {
      title: 'Plan yoxlamadan keçmədi',
      summary: 'Hazırlanan mağaza planında bir neçə düzəliş tələb olunur.',
      fix: 'İstəyinizi daha konkret yazıb yenidən cəhd edin.',
    },
    en: {
      title: 'Store plan could not be verified',
      summary: 'The generated store plan needs a few adjustments.',
      fix: 'Try describing the requested change more specifically.',
    },
    ru: {
      title: 'План не прошёл проверку',
      summary: 'Сформированный план магазина требует небольших правок.',
      fix: 'Опишите желаемое изменение подробнее и повторите попытку.',
    },
  },
  'Ai.SessionNotFound': {
    az: {
      title: 'Söhbət tapılmadı',
      summary: 'Seçdiyiniz söhbət artıq mövcud deyil.',
      fix: 'Yeni söhbət başladıb davam edin.',
    },
    en: {
      title: 'Conversation not found',
      summary: 'The selected conversation is no longer available.',
      fix: 'Start a new conversation to continue.',
    },
    ru: {
      title: 'Диалог не найден',
      summary: 'Выбранный диалог больше недоступен.',
      fix: 'Начните новый диалог, чтобы продолжить.',
    },
  },
  'Ai.PlanNotReady': {
    az: {
      title: 'Tətbiq ediləcək plan yoxdur',
      summary: 'Əvvəlcə mağazanız üçün plan yaradılmalıdır.',
      fix: 'Memara mağaza istəyinizi yazın və hazır olduqda tətbiq edin.',
    },
    en: {
      title: 'No plan ready to apply',
      summary: 'A store plan needs to be prepared first.',
      fix: 'Describe your store to Memar and apply once it is ready.',
    },
    ru: {
      title: 'Нет готового плана',
      summary: 'Сначала нужно подготовить план магазина.',
      fix: 'Опишите магазин Мемару и примените план, когда он будет готов.',
    },
  },
  HTTP_500: {
    az: {
      title: 'Müvəqqəti xəta baş verdi',
      summary: 'Sorğunuz hazırda icra edilə bilmədi.',
      fix: 'Bir neçə saniyə sonra yenidən cəhd edin.',
    },
    en: {
      title: 'Something went wrong',
      summary: 'We could not complete your request right now.',
      fix: 'Please try again in a moment.',
    },
    ru: {
      title: 'Произошла временная ошибка',
      summary: 'Не удалось выполнить запрос в данный момент.',
      fix: 'Пожалуйста, повторите попытку через несколько секунд.',
    },
  },
  NETWORK_ERROR: {
    az: {
      title: 'Bağlantı kəsilib',
      summary: 'Hazırda xidmətlə əlaqə yaradıla bilmədi.',
      fix: 'İnternet bağlantınızı yoxlayın və yenidən cəhd edin.',
    },
    en: {
      title: 'Connection lost',
      summary: 'Unable to reach the service right now.',
      fix: 'Check your connection and try again.',
    },
    ru: {
      title: 'Соединение прервано',
      summary: 'Сейчас не удалось связаться с сервисом.',
      fix: 'Проверьте подключение и повторите попытку.',
    },
  },
};

export function getErrorGuidance(
  code: string | undefined,
  locale?: Locale,
  httpStatus?: number,
): ErrorGuidance | null {
  const active = locale ?? useLocaleStore.getState().locale;
  if (code) {
    const trimmed = code.trim();
    const match = ERROR_REGISTRY[trimmed];
    if (match) {
      return match[active] ?? match.en;
    }
  }
  if (httpStatus) {
    const httpKey = `HTTP_${httpStatus}`;
    const httpMatch = ERROR_REGISTRY[httpKey];
    if (httpMatch) {
      return httpMatch[active] ?? httpMatch.en;
    }
    if (httpStatus >= 500) {
      return ERROR_REGISTRY.HTTP_500[active] ?? ERROR_REGISTRY.HTTP_500.en;
    }
  }
  return null;
}
