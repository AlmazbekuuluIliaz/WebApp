from datetime import date, time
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
            ),
            models.ServiceCategory(
                id="3f690fe9-c4b0-4cc1-8b10-645ed042fb8d",
                title="Аппаратная косметология",
                slug="hardware-cosmetology",
            ),
            models.ServiceCategory(
                id="df9bfa66-ec18-40d7-b7ee-d716862d86d4",
                title="Эстетическая косметология",
                slug="aesthetic-cosmetology",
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
                id="3b874a33-0844-452c-960a-8ecb5ccbd7f2",
                category_id="df9bfa66-ec18-40d7-b7ee-d716862d86d4",
                title="Комбинированная чистка лица",
                slug="kombinirovannaya-chistka-lica",
                description="Комплексная процедура очищения кожи лица",
                price=Decimal("15000.00"),
                duration_minutes=60,
                image_url="/uploads/services/chistka-lica.jpg",
                contraindications="Острые воспаления кожи, индивидуальные противопоказания",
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

        db.commit()
    finally:
        db.close()


if __name__ == "__main__":
    seed()
    print("Seed data loaded.")
