import type { Locale } from '@/i18n/types';
import { useLocaleStore } from '@/i18n/localeStore';

export interface ErrorGuidance {
  title: string;
  summary: string;
  fix: string;
}

interface BilingualGuidance {
  az: ErrorGuidance;
  en: ErrorGuidance;
}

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
  return {
    fixLabel: 'Necə həll etməli',
    technicalDetailLabel: 'Texniki detal',
  };
}

const ERROR_REGISTRY: Record<string, BilingualGuidance> = {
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
  },
  HTTP_500: {
    az: {
      title: 'Server xətası baş verdi',
      summary: 'Backend tərəfində gözlənilməyən texniki xəta yarandı.',
      fix: 'Backend serverin işlədiyini (http://localhost:5095) və SQL Server bağlantısını yoxlayın.',
    },
    en: {
      title: 'Server error occurred',
      summary: 'An unexpected technical error happened on the backend.',
      fix: 'Verify the backend API (http://localhost:5095) and database connection are running.',
    },
  },
  NETWORK_ERROR: {
    az: {
      title: 'Serverlə əlaqə kəsilib',
      summary: 'Backend API-ya (http://localhost:5095) qoşulmaq mümkün olmadı.',
      fix: 'HPS.Api backend proyektinin işə salındığını yoxlayın: dotnet run --project src/Api/HPS.Api/HPS.Api.csproj --urls http://localhost:5095',
    },
    en: {
      title: 'Cannot reach backend server',
      summary: 'Failed to connect to the backend API (http://localhost:5095).',
      fix: 'Make sure HPS.Api is running on http://localhost:5095.',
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
      return active === 'en' ? match.en : match.az;
    }
  }
  if (httpStatus) {
    const httpKey = `HTTP_${httpStatus}`;
    const httpMatch = ERROR_REGISTRY[httpKey];
    if (httpMatch) {
      return active === 'en' ? httpMatch.en : httpMatch.az;
    }
    if (httpStatus >= 500) {
      return active === 'en' ? ERROR_REGISTRY.HTTP_500.en : ERROR_REGISTRY.HTTP_500.az;
    }
  }
  return null;
}
