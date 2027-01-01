
from flask import Flask, render_template, request, jsonify
import pandas as pd
import joblib
import os

app = Flask(__name__)

# ======================================
# LOAD MODEL
# ======================================

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

MODEL_PATH = os.path.join(
    BASE_DIR, "model", "xgb_bank_model.pkl"
)

FEATURE_PATH = os.path.join(
    BASE_DIR, "model", "feature_columns.pkl"
)

model = joblib.load(MODEL_PATH)
feature_columns = joblib.load(FEATURE_PATH)


# ======================================
# HOME
# ======================================

@app.route("/")
def home():
    return render_template("index.html")


# ======================================
# PREDICTION
# ======================================

@app.route("/predict", methods=["POST"])
def predict():
    try:
        customer = request.get_json(silent=True)

        if not isinstance(customer, dict):
            return jsonify({
                "error": "Data nasabah tidak valid."
            }), 400

        required_fields = [
            "age", "job", "marital", "education",
            "default", "balance", "housing", "loan",
            "contact", "day", "month", "duration",
            "campaign", "pdays", "previous", "poutcome"
        ]

        missing = [
            field for field in required_fields
            if field not in customer
        ]

        if missing:
            return jsonify({
                "error": "Data belum lengkap: " + ", ".join(missing)
            }), 400

        input_df = pd.DataFrame([customer])

        numeric_fields = [
            "age", "balance", "day", "duration",
            "campaign", "pdays", "previous"
        ]

        for field in numeric_fields:
            input_df[field] = pd.to_numeric(
                input_df[field], errors="raise"
            )

        # One-Hot Encoding
        # Jangan gunakan drop_first saat prediksi.
        # Kolom yang tidak ada akan diisi 0 melalui reindex.

        input_encoded = pd.get_dummies(
            input_df,
            dtype=int
        )

        input_encoded = input_encoded.reindex(
            columns=feature_columns,
            fill_value=0
        )

        # Prediction
        prediction = int(model.predict(input_encoded)[0])

        probabilities = model.predict_proba(input_encoded)[0]

        positive_index = list(model.classes_).index(1)
        probability_yes = float(probabilities[positive_index])

        return jsonify({
            "prediction": "yes" if prediction == 1 else "no",
            "probability_yes": probability_yes,
            "probability_no": 1 - probability_yes
        })

    except Exception as error:
        return jsonify({
            "error": str(error)
        }), 500


# ======================================
# MODEL INFORMATION
# ======================================

@app.route("/api/model-info")
def model_info():
    return jsonify({
        "algorithm": "XGBoost Classifier",
        "dataset": "Bank Marketing",
        "total_data": 45211,
        "features": len(feature_columns),
        "max_depth": 7,
        "accuracy": 0.8776,
        "precision": 0.4862,
        "recall": 0.8138,
        "f1_score": 0.6087,
        "roc_auc": 0.9280
    })


# ======================================
# RUN APPLICATION
# ======================================

if __name__ == "__main__":
    app.run(
        host="0.0.0.0",
        port=5000,
        debug=True
    )
