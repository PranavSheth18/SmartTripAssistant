# Generated migration to add number_of_days field to Trip model

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("trips", "0002_add_trip_dates_and_location_drop_location"),
    ]

    operations = [
        migrations.AddField(
            model_name="trip",
            name="number_of_days",
            field=models.IntegerField(blank=True, null=True),
        ),
    ]
