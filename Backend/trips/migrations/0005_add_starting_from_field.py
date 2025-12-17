# Generated migration to add starting_from field to Trip model

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("trips", "0004_alter_location_and_add_itinerary"),
    ]

    operations = [
        migrations.AddField(
            model_name="trip",
            name="starting_from",
            field=models.CharField(blank=True, max_length=255, null=True),
        ),
    ]

