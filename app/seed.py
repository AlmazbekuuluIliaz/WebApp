from datetime import date, datetime, time
from decimal import Decimal

from app import models
from app.core.database import SessionLocal
from app.core.security import get_password_hash

# Temporary development seed. SQL_Beatrice_simple.sql defines the schema only
# and does not contain INSERT data, so these rows are sample records for local
# API testing until real clinic data is provided.


def seed() -> None:
    db = SessionLocal()
    try:
        db.merge(
            models.ClinicInfo(
                id="0db33154-9a88-41c3-91de-dc24cc2a4f18",
                name="Beatris",
                description="Медицинский центр эстетической медицины",
                address="Казахстан, г. Атырау, ул. Абая, 10",
                phone="+77001234567",
                whatsapp="+77001234567",
                instagram="https://instagram.com/beatris",
                working_hours="Пн-Сб 09:00-20:00",
                map_url="https://maps.example.com/beatris",
            )
        )

        db.merge(
            models.User(
                id="b6eb7f36-8f3c-45ea-8ce6-64781f6b6c24",
                full_name="Admin Beatris",
                phone="+77000000000",
                email="admin@beatris.kz",
                password_hash=get_password_hash("admin12345"),
                role=models.UserRole.ADMIN,
            )
        )

        categories = [
            models.ServiceCategory(
                id="2c0b07ae-4b62-4c5f-b4bc-4edb886725e2",
                title="Инъекционная косметология",
                slug="injection-cosmetology",
                description=(
                    "Контурная пластика, биоревитализация, мезотерапия и "
                    "ботулинотерапия — инъекционные методики для увлажнения, "
                    "омоложения и коррекции возрастных изменений кожи."
                ),
                image_url="/uploads/categories/injection-cosmetology.jpg",
                sort_order=1,
            ),
            models.ServiceCategory(
                id="3f690fe9-c4b0-4cc1-8b10-645ed042fb8d",
                title="Аппаратная косметология",
                slug="hardware-cosmetology",
                description=(
                    "Безоперационные процедуры на современном оборудовании: "
                    "лазерные методики, SMAS- и RF-лифтинг, фотоомоложение для "
                    "подтяжки, обновления и оздоровления кожи."
                ),
                image_url="/uploads/categories/hardware-cosmetology.jpg",
                sort_order=2,
            ),
            models.ServiceCategory(
                id="df9bfa66-ec18-40d7-b7ee-d716862d86d4",
                title="Эстетическая косметология",
                slug="aesthetic-cosmetology",
                description=(
                    "Чистки, пилинги, уходовые программы и массаж лица — "
                    "базовый уход за кожей для чистоты, тонуса и здорового "
                    "сияния."
                ),
                image_url="/uploads/categories/aesthetic-cosmetology.jpg",
                sort_order=3,
            ),
            models.ServiceCategory(
                id="163ba87d-1b0e-45de-bd09-c35b27e142a9",
                title="Трихология",
                slug="trihologiya",
                description=(
                    "Диагностика и лечение волос и кожи головы: борьба с "
                    "выпадением, перхотью и нарушениями роста волос под "
                    "контролем врача-трихолога."
                ),
                image_url="/uploads/categories/trihologiya.jpg",
                sort_order=4,
            ),
            models.ServiceCategory(
                id="7e9c1a2b-4d3f-4a6b-8c1d-2e3f4a5b6c7d",
                title="Пластическая хирургия",
                slug="plastic-surgery",
                description=(
                    "Хирургическая коррекция черт лица и контуров тела: "
                    "консультации и операции, которые проводят "
                    "сертифицированные пластические хирурги."
                ),
                image_url="/uploads/categories/plastic-surgery.jpg",
                sort_order=5,
            ),
            models.ServiceCategory(
                id="1f2e3d4c-5b6a-4798-9a0b-1c2d3e4f5a6b",
                title="Консультации специалистов",
                slug="specialist-consultations",
                description=(
                    "Первичный приём косметолога, дерматолога и трихолога: "
                    "осмотр, индивидуальный подбор процедур и составление "
                    "плана лечения."
                ),
                image_url="/uploads/categories/specialist-consultations.jpg",
                sort_order=6,
            ),
        ]
        for category in categories:
            db.merge(category)

        services = [
            models.Service(
                id="661b9091-86a4-4512-aa0d-162c8d0c2db0",
                category_id="2c0b07ae-4b62-4c5f-b4bc-4edb886725e2",
                title="Биоревитализация",
                slug="biorevitalizatsiya",
                description="Инъекционная процедура для увлажнения и восстановления кожи",
                price=Decimal("25000.00"),
                duration_minutes=60,
                image_url="/uploads/services/biorevitalizatsiya.jpg",
                contraindications="Беременность, воспалительные процессы, индивидуальные противопоказания",
                is_active=True,
            ),
            models.Service(
                id="6a070d8b-b2fa-4207-bab5-df716983ef74",
                category_id="2c0b07ae-4b62-4c5f-b4bc-4edb886725e2",
                title="Мезотерапия",
                slug="mezoterapiya",
                description=(
                    "Инъекционная косметологическая процедура, при которой в "
                    "средние слои кожи вводятся индивидуально подобранные "
                    "«мезококтейли» из витаминов, аминокислот, пептидов и "
                    "гиалуроновой кислоты."
                ),
                price=Decimal("15000.00"),
                duration_minutes=50,
                image_url="/uploads/services/mezoterapiya.jpg",
                contraindications=(
                    "Беременность и лактация, воспалительные и инфекционные "
                    "процессы кожи в зоне инъекции, нарушения свёртываемости "
                    "крови, аллергия на компоненты коктейля, обострение "
                    "хронических заболеваний, онкологические заболевания."
                ),
                is_active=True,
            ),
            models.Service(
                id="bd584505-14aa-4f7a-974f-b23e88cb65c5",
                category_id="2c0b07ae-4b62-4c5f-b4bc-4edb886725e2",
                title="Ботулинотерапия",
                slug="botulinoterapiya",
                description=(
                    "Инъекционная методика, направленная на коррекцию "
                    "мимических морщин и предотвращение их углубления."
                ),
                price=Decimal("20000.00"),
                duration_minutes=30,
                image_url="/uploads/services/botulinoterapiya.jpg",
                contraindications=(
                    "Беременность и лактация, миастения и нервно-мышечные "
                    "заболевания, воспаления и повреждения кожи в зоне "
                    "инъекции, нарушения свёртываемости крови, приём "
                    "антикоагулянтов, индивидуальная непереносимость "
                    "препарата, онкологические заболевания."
                ),
                is_active=True,
            ),
            models.Service(
                id="c3d4e5f6-3333-4c4d-8e5f-3a4b5c6d7e8f",
                category_id="2c0b07ae-4b62-4c5f-b4bc-4edb886725e2",
                title="Контурная пластика",
                slug="konturnaya-plastika",
                description=(
                    "Инъекционное введение филлеров на основе гиалуроновой "
                    "кислоты для восполнения объёма, коррекции формы губ и "
                    "скул и разглаживания глубоких складок. Стоимость зависит "
                    "от препарата и объёма (за 1 мл)."
                ),
                price=Decimal("60000.00"),
                duration_minutes=60,
                image_url="/uploads/services/konturnaya-plastika.jpg",
                contraindications=(
                    "Беременность и лактация, воспаления и повреждения кожи в "
                    "зоне коррекции, склонность к келоидным рубцам, нарушения "
                    "свёртываемости крови, аутоиммунные заболевания, "
                    "индивидуальная непереносимость гиалуроновой кислоты, "
                    "онкологические заболевания."
                ),
                is_active=True,
            ),
            models.Service(
                id="d4e5f6a7-4444-4d5e-9f6a-4b5c6d7e8f90",
                category_id="2c0b07ae-4b62-4c5f-b4bc-4edb886725e2",
                title="Плазмолифтинг",
                slug="plazmolifting",
                description=(
                    "Инъекции собственной обогащённой тромбоцитами плазмы "
                    "пациента для стимуляции регенерации, улучшения тонуса и "
                    "цвета кожи."
                ),
                price=Decimal("22000.00"),
                duration_minutes=45,
                image_url="/uploads/services/plazmolifting.jpg",
                contraindications=(
                    "Беременность и лактация, заболевания крови и нарушения "
                    "свёртываемости, острые инфекционные и воспалительные "
                    "процессы, приём антикоагулянтов, аутоиммунные и "
                    "онкологические заболевания."
                ),
                is_active=True,
            ),
            models.Service(
                id="e5f6a7b8-5555-4e6f-8a7b-5c6d7e8f9012",
                category_id="2c0b07ae-4b62-4c5f-b4bc-4edb886725e2",
                title="Биоармирование",
                slug="bioarmirovanie",
                description=(
                    "Создание поддерживающего каркаса в коже введением "
                    "гиалуроновой кислоты по специальным линиям для лифтинга "
                    "и профилактики возрастного птоза."
                ),
                price=Decimal("50000.00"),
                duration_minutes=60,
                image_url="/uploads/services/bioarmirovanie.jpg",
                contraindications=(
                    "Беременность и лактация, воспаления и повреждения кожи в "
                    "зоне процедуры, нарушения свёртываемости крови, "
                    "склонность к келоидным рубцам, индивидуальная "
                    "непереносимость препарата, онкологические заболевания."
                ),
                is_active=True,
            ),
            models.Service(
                id="f6a7b8c9-6666-4f70-9b8c-6d7e8f901234",
                category_id="2c0b07ae-4b62-4c5f-b4bc-4edb886725e2",
                title="Липолитики",
                slug="lipolitiki",
                description=(
                    "Инъекции липолитических препаратов для коррекции "
                    "локальных жировых отложений и моделирования контуров "
                    "лица и тела. Стоимость зависит от зоны и количества "
                    "процедур."
                ),
                price=Decimal("16000.00"),
                duration_minutes=40,
                image_url="/uploads/services/lipolitiki.jpg",
                contraindications=(
                    "Беременность и лактация, нарушения свёртываемости крови, "
                    "заболевания печени и почек, желчнокаменная болезнь, "
                    "аутоиммунные и онкологические заболевания, "
                    "индивидуальная непереносимость."
                ),
                is_active=True,
            ),
            models.Service(
                id="cfb67935-1d0e-4f75-b78e-b1a96f7bcf5c",
                category_id="3f690fe9-c4b0-4cc1-8b10-645ed042fb8d",
                title="SMAS-лифтинг",
                slug="smas-lifting",
                description="Аппаратная методика безоперационной подтяжки кожи",
                price=Decimal("45000.00"),
                duration_minutes=90,
                image_url="/uploads/services/smas-lifting.jpg",
                contraindications="Беременность, кардиостимулятор, острые воспаления",
                is_active=True,
            ),
            models.Service(
                id="a7b8c9d0-7777-4071-8c9d-7e8f90123456",
                category_id="3f690fe9-c4b0-4cc1-8b10-645ed042fb8d",
                title="RF-лифтинг",
                slug="rf-lifting",
                description=(
                    "Радиочастотное воздействие прогревает глубокие слои "
                    "кожи, стимулирует выработку коллагена и обеспечивает "
                    "безоперационную подтяжку и уплотнение кожи."
                ),
                price=Decimal("30000.00"),
                duration_minutes=60,
                image_url="/uploads/services/rf-lifting.jpg",
                contraindications=(
                    "Беременность и лактация, кардиостимулятор и "
                    "металлические импланты в зоне воздействия, "
                    "онкологические заболевания, острые воспалительные "
                    "процессы и повреждения кожи, повышенная температура тела."
                ),
                is_active=True,
            ),
            models.Service(
                id="b8c9d0e1-8888-4182-9d0e-8f9012345678",
                category_id="3f690fe9-c4b0-4cc1-8b10-645ed042fb8d",
                title="Лазерное омоложение",
                slug="lazernoe-omolozhenie",
                description=(
                    "Лазерное воздействие для обновления кожи, разглаживания "
                    "мелких морщин, выравнивания тона и рельефа и сокращения "
                    "следов постакне."
                ),
                price=Decimal("35000.00"),
                duration_minutes=60,
                image_url="/uploads/services/lazernoe-omolozhenie.jpg",
                contraindications=(
                    "Беременность и лактация, свежий загар, онкологические "
                    "заболевания, фотодерматозы и приём фотосенсибилизирующих "
                    "препаратов, острые воспаления и повреждения кожи, "
                    "склонность к келоидным рубцам."
                ),
                is_active=True,
            ),
            models.Service(
                id="c9d0e1f2-9999-4293-8e1f-901234567890",
                category_id="3f690fe9-c4b0-4cc1-8b10-645ed042fb8d",
                title="Фотоомоложение",
                slug="fotoomolozhenie",
                description=(
                    "Воздействие широкополосным импульсным светом (IPL) для "
                    "устранения пигментации и сосудистых звёздочек, "
                    "выравнивания цвета и повышения тонуса кожи."
                ),
                price=Decimal("25000.00"),
                duration_minutes=45,
                image_url="/uploads/services/fotoomolozhenie.jpg",
                contraindications=(
                    "Беременность и лактация, свежий загар, фотодерматозы и "
                    "приём фотосенсибилизирующих препаратов, онкологические "
                    "заболевания, острые воспаления кожи в зоне воздействия."
                ),
                is_active=True,
            ),
            models.Service(
                id="d0e1f2a3-aaaa-43a4-9f20-012345678901",
                category_id="163ba87d-1b0e-45de-bd09-c35b27e142a9",
                title="Лазерная эпиляция",
                slug="lazernaya-epilyatsiya",
                description=(
                    "Удаление нежелательных волос лазером за счёт разрушения "
                    "волосяных фолликулов. Стоимость зависит от обрабатываемой "
                    "зоны."
                ),
                price=Decimal("8000.00"),
                duration_minutes=30,
                image_url="/uploads/services/lazernaya-epilyatsiya.jpg",
                contraindications=(
                    "Беременность и лактация, свежий загар, онкологические "
                    "заболевания, фотодерматозы и приём фотосенсибилизирующих "
                    "препаратов, воспаления и повреждения кожи в зоне "
                    "эпиляции, сахарный диабет в стадии декомпенсации."
                ),
                is_active=True,
            ),
            models.Service(
                id="e1f2a3b4-bbbb-44b5-8a31-123456789012",
                category_id="3f690fe9-c4b0-4cc1-8b10-645ed042fb8d",
                title="Микротоковая терапия",
                slug="mikrotokovaya-terapiya",
                description=(
                    "Воздействие слабыми импульсными токами для лимфодренажа, "
                    "повышения тонуса кожи и мышц, уменьшения отёчности и "
                    "улучшения микроциркуляции."
                ),
                price=Decimal("12000.00"),
                duration_minutes=40,
                image_url="/uploads/services/mikrotokovaya-terapiya.jpg",
                contraindications=(
                    "Беременность, кардиостимулятор и нарушения сердечного "
                    "ритма, онкологические заболевания, эпилепсия, "
                    "индивидуальная непереносимость тока, повреждения кожи в "
                    "зоне воздействия."
                ),
                is_active=True,
            ),
            models.Service(
                id="3b874a33-0844-452c-960a-8ecb5ccbd7f2",
                category_id="df9bfa66-ec18-40d7-b7ee-d716862d86d4",
                title="Комбинированная чистка лица",
                slug="kombinirovannaya-chistka-lica",
                description=(
                    "Комплексное очищение кожи лица: распаривание, "
                    "ультразвуковая и механическая чистка, удаление "
                    "загрязнений и комедонов с последующим успокаивающим "
                    "уходом и маской."
                ),
                price=Decimal("15000.00"),
                duration_minutes=60,
                image_url="/uploads/services/chistka-lica.jpg",
                contraindications=(
                    "Острые воспалительные и гнойничковые процессы кожи, "
                    "герпес в стадии обострения, свежие повреждения и травмы "
                    "кожи, тяжёлый купероз, индивидуальная непереносимость "
                    "используемых средств."
                ),
                is_active=True,
            ),
            models.Service(
                id="f2a3b4c5-cccc-4506-9b42-234567890123",
                category_id="df9bfa66-ec18-40d7-b7ee-d716862d86d4",
                title="Химический пилинг",
                slug="himicheskiy-piling",
                description=(
                    "Контролируемое нанесение кислотных составов для "
                    "отшелушивания ороговевшего слоя, выравнивания тона и "
                    "рельефа кожи, сокращения пигментации и следов постакне."
                ),
                price=Decimal("12000.00"),
                duration_minutes=45,
                image_url="/uploads/services/himicheskiy-piling.jpg",
                contraindications=(
                    "Беременность и лактация, свежий загар, активные "
                    "воспаления и герпес в стадии обострения, повреждения "
                    "кожи, индивидуальная непереносимость кислот, "
                    "онкологические заболевания."
                ),
                is_active=True,
            ),
            models.Service(
                id="a3b4c5d6-dddd-4617-8c53-345678901234",
                category_id="df9bfa66-ec18-40d7-b7ee-d716862d86d4",
                title="Уходовая программа для лица",
                slug="uhodovaya-programma-dlya-lica",
                description=(
                    "Комплексный уход за кожей лица с очищением, увлажнением "
                    "и питанием, подобранный индивидуально под тип и состояние "
                    "кожи."
                ),
                price=Decimal("10000.00"),
                duration_minutes=60,
                image_url="/uploads/services/uhodovaya-programma-dlya-lica.jpg",
                contraindications=(
                    "Острые воспалительные процессы и повреждения кожи, "
                    "индивидуальная непереносимость компонентов средств."
                ),
                is_active=True,
            ),
            models.Service(
                id="b4c5d6e7-eeee-4728-9d64-456789012345",
                category_id="df9bfa66-ec18-40d7-b7ee-d716862d86d4",
                title="Альгинатная маска",
                slug="alginatnaya-maska",
                description=(
                    "Пластифицирующая маска на основе альгинатов для "
                    "увлажнения, повышения тонуса и улучшения цвета кожи; "
                    "часто завершает уходовые процедуры."
                ),
                price=Decimal("5000.00"),
                duration_minutes=30,
                image_url="/uploads/services/alginatnaya-maska.jpg",
                contraindications=(
                    "Индивидуальная непереносимость компонентов, повреждения "
                    "и острые воспаления кожи в зоне нанесения."
                ),
                is_active=True,
            ),
            models.Service(
                id="c5d6e7f8-ffff-4839-8e75-567890123456",
                category_id="df9bfa66-ec18-40d7-b7ee-d716862d86d4",
                title="Массаж лица",
                slug="massazh-lica",
                description=(
                    "Ручной массаж лица для улучшения микроциркуляции, "
                    "повышения тонуса мышц и кожи, уменьшения отёчности и "
                    "расслабления."
                ),
                price=Decimal("7000.00"),
                duration_minutes=45,
                image_url="/uploads/services/massazh-lica.jpg",
                contraindications=(
                    "Острые воспалительные и гнойничковые процессы кожи, "
                    "герпес в стадии обострения, повреждения кожи, "
                    "онкологические заболевания, повышенная температура тела."
                ),
                is_active=True,
            ),
            models.Service(
                id="d6e7f8a9-0a0a-494a-9f86-678901234567",
                category_id="df9bfa66-ec18-40d7-b7ee-d716862d86d4",
                title="Карбокситерапия",
                slug="karboksiterapiya",
                description=(
                    "Неинвазивная карбокситерапия — нанесение составов, "
                    "насыщающих кожу углекислым газом, для активизации "
                    "кровообращения, насыщения тканей кислородом и улучшения "
                    "тонуса и цвета лица."
                ),
                price=Decimal("9000.00"),
                duration_minutes=40,
                image_url="/uploads/services/karboksiterapiya.jpg",
                contraindications=(
                    "Беременность и лактация, острые воспаления и повреждения "
                    "кожи, индивидуальная непереносимость компонентов, "
                    "тяжёлые заболевания дыхательной и сердечно-сосудистой "
                    "систем."
                ),
                is_active=True,
            ),
        ]
        for service in services:
            db.merge(service)

        specialists = [
            models.Specialist(
                id="4bd38fe7-6d07-43c6-81c1-47e7e1279356",
                full_name="Иванова Анна Сергеевна",
                position="Врач-косметолог",
                specialization="Инъекционная косметология",
                experience_years=8,
                photo_url="/uploads/specialists/ivanova.jpg",
                is_active=True,
            ),
            models.Specialist(
                id="fc108ab7-29b8-4cb0-89bf-e522408594c0",
                full_name="Омарова Динара Муратовна",
                position="Дерматолог",
                specialization="Аппаратная косметология",
                experience_years=7,
                photo_url="/uploads/specialists/omarova.jpg",
                is_active=True,
            ),
        ]
        for specialist in specialists:
            db.merge(specialist)

        specialist_services = [
            ("4bd38fe7-6d07-43c6-81c1-47e7e1279356", "661b9091-86a4-4512-aa0d-162c8d0c2db0"),
            ("4bd38fe7-6d07-43c6-81c1-47e7e1279356", "3b874a33-0844-452c-960a-8ecb5ccbd7f2"),
            ("fc108ab7-29b8-4cb0-89bf-e522408594c0", "cfb67935-1d0e-4f75-b78e-b1a96f7bcf5c"),
            ("fc108ab7-29b8-4cb0-89bf-e522408594c0", "3b874a33-0844-452c-960a-8ecb5ccbd7f2"),
        ]
        for specialist_id, service_id in specialist_services:
            db.merge(models.SpecialistService(specialist_id=specialist_id, service_id=service_id))

        schedules = [
            models.DoctorSchedule(
                id="2987c34e-8b39-498a-b847-cc58ea412001",
                specialist_id="4bd38fe7-6d07-43c6-81c1-47e7e1279356",
                schedule_date=date(2026, 5, 20),
                start_time=time(9, 0),
                end_time=time(15, 0),
                is_available=True,
            ),
            models.DoctorSchedule(
                id="2987c34e-8b39-498a-b847-cc58ea412002",
                specialist_id="fc108ab7-29b8-4cb0-89bf-e522408594c0",
                schedule_date=date(2026, 5, 20),
                start_time=time(10, 0),
                end_time=time(18, 0),
                is_available=True,
            ),
        ]
        for schedule_item in schedules:
            db.merge(schedule_item)

        db.merge(
            models.Appointment(
                id="19d00e0f-9ce0-4fa1-8074-3e2f24020ad3",
                patient_id=None,
                patient_name="Айгуль Нурланова",
                patient_phone="+77001234567",
                service_id="661b9091-86a4-4512-aa0d-162c8d0c2db0",
                specialist_id="4bd38fe7-6d07-43c6-81c1-47e7e1279356",
                appointment_date=date(2026, 5, 20),
                appointment_time=time(10, 0),
                status=models.AppointmentStatus.CONFIRMED,
                comment="Первичная консультация",
            )
        )

        review_source_url = "https://2gis.kz/atyrau/firm/70000001034947642/tab/reviews"
        reviews = [
            models.Review(
                id="7b1f43f1-0a01-4f1d-9f10-000000000001",
                author_name="A5",
                rating=5,
                text="Постоянный клиент отмечает приветливого администратора, чистые кабинеты, аккуратные инструменты и стабильное качество услуг.",
                source="2gis",
                source_url=review_source_url,
                is_published=True,
                sort_order=1,
                published_at=datetime(2026, 4, 1, 12, 0),
            ),
            models.Review(
                id="7b1f43f1-0a01-4f1d-9f10-000000000002",
                author_name="Айжан Тулетаева",
                rating=5,
                text="Клиентка благодарит мастера Диану за аккуратный и качественный педикюр, отмечает внимательное отношение.",
                source="2gis",
                source_url=review_source_url,
                is_published=True,
                sort_order=2,
                published_at=datetime(2026, 4, 1, 12, 5),
            ),
            models.Review(
                id="7b1f43f1-0a01-4f1d-9f10-000000000003",
                author_name="Галина",
                rating=5,
                text="Гость отмечает приятную атмосферу, расслабляющий отдых и работу мастера Алмагуль.",
                source="2gis",
                source_url=review_source_url,
                is_published=True,
                sort_order=3,
                published_at=datetime(2026, 3, 20, 12, 0),
            ),
            models.Review(
                id="7b1f43f1-0a01-4f1d-9f10-000000000004",
                author_name="Иришка",
                rating=5,
                text="Клиентке понравилось вежливое обслуживание и работа специалиста по шугарингу, салон готова советовать знакомым.",
                source="2gis",
                source_url=review_source_url,
                is_published=True,
                sort_order=4,
                published_at=datetime(2025, 10, 14, 12, 0),
            ),
            models.Review(
                id="7b1f43f1-0a01-4f1d-9f10-000000000005",
                author_name="Zharkynw Dzhamenov",
                rating=5,
                text="Посетитель благодарит парикмахера Раю и команду за вежливость и красивый результат по волосам.",
                source="2gis",
                source_url=review_source_url,
                is_published=True,
                sort_order=5,
                published_at=datetime(2025, 10, 14, 12, 5),
            ),
            models.Review(
                id="7b1f43f1-0a01-4f1d-9f10-000000000006",
                author_name="Зара М",
                rating=5,
                text="Клиент отмечает хороший салон и выбор уходовых средств для волос.",
                source="2gis",
                source_url=review_source_url,
                is_published=True,
                sort_order=6,
                published_at=datetime(2025, 8, 25, 12, 0),
            ),
            models.Review(
                id="7b1f43f1-0a01-4f1d-9f10-000000000007",
                author_name="Айгуль Кейкешева",
                rating=5,
                text="Посетительница регулярно ходит к мастеру Рае и каждый раз остаётся довольна стрижкой и настроением после визита.",
                source="2gis",
                source_url=review_source_url,
                is_published=True,
                sort_order=7,
                published_at=datetime(2026, 2, 8, 12, 0),
            ),
            models.Review(
                id="7b1f43f1-0a01-4f1d-9f10-000000000008",
                author_name="Гульжан Аблаева",
                rating=5,
                text="Клиентка хвалит салон и мастера Балкенже за удачную стрижку каскадом на длинные волосы.",
                source="2gis",
                source_url=review_source_url,
                is_published=True,
                sort_order=8,
                published_at=datetime(2026, 1, 12, 12, 0),
            ),
            models.Review(
                id="7b1f43f1-0a01-4f1d-9f10-000000000009",
                author_name="Tatyana Chugunova",
                rating=5,
                text="Постоянная клиентка благодарит мастера Раю за профессионализм, ответственность и преображающий результат.",
                source="2gis",
                source_url=review_source_url,
                is_published=True,
                sort_order=9,
                published_at=datetime(2025, 12, 17, 12, 0),
            ),
            models.Review(
                id="7b1f43f1-0a01-4f1d-9f10-000000000010",
                author_name="Екатерина Денисенко",
                rating=5,
                text="Клиентка много лет посещает салон, выделяет внимательных мастеров, качественные стрижки, окрашивание, маникюр и педикюр.",
                source="2gis",
                source_url=review_source_url,
                is_published=True,
                sort_order=10,
                published_at=datetime(2025, 12, 17, 12, 5),
            ),
            models.Review(
                id="7b1f43f1-0a01-4f1d-9f10-000000000011",
                author_name="kira dugaleva",
                rating=5,
                text="Посетительница благодарит мастера Раю за окрашивание, стрижку и вежливое отношение.",
                source="2gis",
                source_url=review_source_url,
                is_published=True,
                sort_order=11,
                published_at=datetime(2025, 11, 16, 12, 0),
            ),
            models.Review(
                id="7b1f43f1-0a01-4f1d-9f10-000000000012",
                author_name="Nurgul Mukhambetova",
                rating=5,
                text="Клиентка отмечает быструю доставку продукции Christina и приятный комплимент от менеджера Виктории.",
                source="2gis",
                source_url=review_source_url,
                is_published=True,
                sort_order=12,
                published_at=datetime(2025, 10, 18, 12, 0),
            ),
        ]
        for review in reviews:
            db.merge(review)

        db.commit()
    finally:
        db.close()


if __name__ == "__main__":
    seed()
    print("Seed data loaded.")
