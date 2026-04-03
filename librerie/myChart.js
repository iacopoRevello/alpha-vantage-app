"use strict";

class MyChart {

  #chartOptions = {
    type: "bar",
    data: {
      labels: [],
      datasets: [{
        label: "",
        data: [],
        backgroundColor: [],
        borderColor: [],
        borderWidth: 1
      }]
    },
    options: {
      scales: {
        y: {
          beginAtZero: true
        }
      },
      plugins: {
        title: {
          display: true,
          text: '',
          font: {
            size: 18,
            weight: 'bold',
            family: 'Arial'
          },
          color: '#333'
        },
        legend: {
          display: false
        }
      },
      responsive: true,
      maintainAspectRatio: false
    }
  };

  setChartOptions(type, keysArray, valuesArray, colorsArray = [], borderColorsArray = [], chartTitle = '') {

    this.#chartOptions.type = type;
    this.#chartOptions.data.labels = keysArray;
    this.#chartOptions.data.datasets[0].data = valuesArray;

    if (!colorsArray || colorsArray.length == 0) {
      colorsArray = valuesArray.map(() =>
        `rgb(${this.#random(0,256)},${this.#random(0,256)},${this.#random(0,256)})`
      );
    }

    if (!borderColorsArray || borderColorsArray.length == 0) {
      borderColorsArray = colorsArray;
    }

    this.#chartOptions.data.datasets[0].backgroundColor = colorsArray;
    this.#chartOptions.data.datasets[0].borderColor = borderColorsArray;

    this.#chartOptions.data.datasets[0].fill = (type == "line") ? false : true;
    this.#chartOptions.data.datasets[0].tension = (type == "line") ? 0.3 : 0;

    if (type == "pie" || type == "doughnut") {
      delete this.#chartOptions.options.scales;
      this.#chartOptions.options.plugins.legend.display = true;
    } else {
      this.#chartOptions.options.scales = { y: { beginAtZero: true } };
      this.#chartOptions.options.plugins.legend.display = false;
    }

    this.#chartOptions.options.plugins.title.display = !!chartTitle;
    this.#chartOptions.options.plugins.title.text = chartTitle;

    this.#chartOptions.options.responsive = true;
    this.#chartOptions.options.maintainAspectRatio = false;
  }

  getChartOptions() {
    return this.#chartOptions;
  }

  setWhiteBackground(canvas) {
    const ctx = canvas.getContext("2d");
    ctx.save();
    ctx.globalCompositeOperation = "destination-over";
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
  }

  #random(min, max) {
    return Math.floor(Math.random() * (max - min) + min);
  }

}

let myChart = new MyChart();