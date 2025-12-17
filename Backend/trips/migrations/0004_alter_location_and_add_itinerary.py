# Generated migration to change location field to TextField and add itinerary JSONField

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("trips", "0003_add_number_of_days_to_trip"),
    ]

    operations = [
        migrations.AlterField(
            model_name="trip",
            name="location",
            field=models.TextField(blank=True),
        ),
        migrations.AddField(
            model_name="trip",
            name="itinerary",
            field=models.JSONField(blank=True, default=dict),
        ),
    ]
