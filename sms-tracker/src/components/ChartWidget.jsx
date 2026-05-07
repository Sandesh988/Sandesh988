import {
  Chart as ChartJS,
  ArcElement,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Tooltip,
  Legend,
  Title,
} from 'chart.js'
import { Pie, Bar, Line } from 'react-chartjs-2'

// Register all Chart.js components once here — required by react-chartjs-2 v5+
ChartJS.register(
  ArcElement,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Tooltip,
  Legend,
  Title
)

// Chart color palette — one color per slice/bar
const CHART_COLORS = [
  '#1D9E75', // teal
  '#D85A30', // coral
  '#BA7517', // amber
  '#378ADD', // blue
  '#D4537E', // pink
  '#639922', // green
  '#7F77DD', // purple
  '#888780', // gray
]

// Props:
//   type   — 'pie' | 'bar' | 'line'
//   labels — array of strings  e.g. ['Food', 'Shopping']
//   data   — array of numbers  e.g. [2300, 5800]
//   title  — string shown above the chart
function ChartWidget({ type = 'pie', labels = [], data = [], title = '' }) {
  const chartData = {
    labels,
    datasets: [
      {
        label: title,
        data,
        backgroundColor: CHART_COLORS.slice(0, data.length),
        borderColor: '#ffffff',
        borderWidth: 2,
        tension: 0.4,        // smooth curves for line chart
        fill: false,
      },
    ],
  }

  const options = {
    responsive: true,
    plugins: {
      legend: {
        position: type === 'pie' ? 'right' : 'top',
        labels: { font: { size: 13 } },
      },
      title: {
        display: !!title,
        text: title,
        font: { size: 15, weight: '500' },
        padding: { bottom: 16 },
      },
    },
    // Bar and line charts need axis scales — pie chart does not
    ...(type !== 'pie' && {
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            // Format y-axis as ₹ amounts
            callback: (value) => `₹${value.toLocaleString('en-IN')}`,
          },
        },
      },
    }),
  }

  return (
    <div style={{
      background: '#ffffff',
      borderRadius: '12px',
      padding: '20px',
      border: '1px solid #e8e8e8',
    }}>
      {type === 'pie'  && <Pie  data={chartData} options={options} />}
      {type === 'bar'  && <Bar  data={chartData} options={options} />}
      {type === 'line' && <Line data={chartData} options={options} />}
    </div>
  )
}

export default ChartWidget