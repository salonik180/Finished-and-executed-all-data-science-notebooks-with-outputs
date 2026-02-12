import React from 'react';
import { Dimensions, Text, View } from 'react-native';
import { BarChart } from 'react-native-chart-kit';

interface SalesChartProps {
  data: { label: string; value: number }[];
}

const SalesChart: React.FC<SalesChartProps> = ({ data }) => {
  if (data.length === 0) return <Text style={{ textAlign: 'center', marginTop: 20 }}>No sales data to display</Text>;

  const labels = data.map(d => d.label);
  const values = data.map(d => d.value);

  return (
    <View>
      <BarChart
        data={{
          labels,
          datasets: [{ data: values }],
        }}
        width={Dimensions.get('window').width - 40} // chart width
        height={220}
        yAxisLabel="$"
        chartConfig={{
          backgroundGradientFrom: '#f0f4f7',
          backgroundGradientTo: '#f0f4f7',
          color: (opacity = 1) => `rgba(78, 145, 249, ${opacity})`,
          labelColor: (opacity = 1) => `rgba(85, 85, 85, ${opacity})`,
          propsForDots: { r: '6', strokeWidth: '2', stroke: '#4e91f9' },
        }}
        style={{ marginVertical: 8, borderRadius: 12 }}
      />
    </View>
  );
};

export default SalesChart;
