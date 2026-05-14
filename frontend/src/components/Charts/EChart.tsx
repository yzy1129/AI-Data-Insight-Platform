import React, { useRef, useEffect, useMemo } from 'react';
import * as echarts from 'echarts';
import { useThemeStore } from '../../stores/themeStore';

interface EChartProps {
  option: echarts.EChartsOption;
  style?: React.CSSProperties;
  theme?: string;
}

const EChart: React.FC<EChartProps> = ({ option, style, theme: themeProp }) => {
  const { isDark } = useThemeStore();
  const theme = themeProp ?? (isDark ? 'dark' : undefined);
  const chartRef = useRef<HTMLDivElement>(null);
  const chartInstance = useRef<echarts.ECharts | null>(null);

  useEffect(() => {
    if (!chartRef.current) return;

    chartInstance.current = echarts.init(chartRef.current, theme);

    const handleResize = () => chartInstance.current?.resize();
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      chartInstance.current?.dispose();
    };
  }, [theme]);

  const stableOption = useMemo(() => option, [JSON.stringify(option)]);

  useEffect(() => {
    if (chartInstance.current) {
      chartInstance.current.setOption(stableOption, true);
    }
  }, [stableOption]);

  return (
    <div
      ref={chartRef}
      style={{ width: '100%', height: 400, ...style }}
      role="img"
      aria-label="数据图表"
    />
  );
};

export default EChart;

const WARM_COLORS = [
  '#E8785A', '#D4A853', '#5BA88A', '#7B8EC8',
  '#C47D5A', '#B8964A', '#4A9B7A', '#6B7EB8',
  '#E89878', '#D4B868',
];

export const getChartColors = () => {
  const isDark = document.documentElement.getAttribute('data-theme') !== 'light';
  return {
    tooltipBg: isDark ? '#1C1A1E' : '#ffffff',
    tooltipBorder: isDark ? '#2A2830' : '#e8e8e8',
    tooltipText: isDark ? '#E8E2DC' : '#1a1a1a',
    axisLine: isDark ? '#2A2830' : '#e0e0e0',
    splitLine: isDark ? '#1C1A1E' : '#f0f0f0',
    axisLabel: isDark ? '#9C9590' : '#888888',
    titleText: isDark ? '#E8E2DC' : '#1a1a1a',
    labelText: isDark ? '#F5F0EB' : '#333333',
    pieBorder: isDark ? '#1C1A1E' : '#ffffff',
    surface: isDark ? '#1C1A1E' : '#ffffff',
  };
};

export const buildChartOption = (
  chartType: string,
  data: any,
  title?: string
): echarts.EChartsOption => {
  const c = getChartColors();

  const baseOption: echarts.EChartsOption = {
    backgroundColor: 'transparent',
    title: title ? {
      text: title,
      textStyle: {
        color: c.titleText,
        fontSize: 14,
        fontFamily: "'Outfit', sans-serif",
        fontWeight: 500,
      },
      left: 'center',
    } : undefined,
    tooltip: {
      trigger: 'axis',
      backgroundColor: c.tooltipBg,
      borderColor: c.tooltipBorder,
      textStyle: { color: c.tooltipText, fontFamily: "'Outfit', sans-serif", fontSize: 13 },
    },
    grid: { top: title ? 60 : 30, right: 20, bottom: 40, left: 60, containLabel: true },
    textStyle: { color: c.axisLabel, fontFamily: "'Outfit', sans-serif" },
  };

  switch (chartType) {
    case 'line':
      return {
        ...baseOption,
        xAxis: {
          type: 'category',
          data: data.labels,
          axisLine: { lineStyle: { color: c.axisLine } },
          axisLabel: { color: c.axisLabel, fontFamily: "'Outfit', sans-serif" },
        },
        yAxis: {
          type: 'value',
          axisLine: { lineStyle: { color: c.axisLine } },
          splitLine: { lineStyle: { color: c.splitLine } },
          axisLabel: { color: c.axisLabel, fontFamily: "'Outfit', sans-serif" },
        },
        series: [{
          type: 'line',
          data: data.values,
          smooth: true,
          lineStyle: { color: '#E8785A', width: 2 },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: 'rgba(232, 120, 90, 0.25)' },
              { offset: 1, color: 'rgba(232, 120, 90, 0.02)' },
            ]),
          },
          itemStyle: { color: '#E8785A' },
        }],
      };

    case 'bar':
      return {
        ...baseOption,
        xAxis: {
          type: 'category',
          data: data.labels,
          axisLine: { lineStyle: { color: c.axisLine } },
          axisLabel: { color: c.axisLabel, rotate: data.labels?.length > 8 ? 30 : 0, fontFamily: "'Outfit', sans-serif" },
        },
        yAxis: {
          type: 'value',
          axisLine: { lineStyle: { color: c.axisLine } },
          splitLine: { lineStyle: { color: c.splitLine } },
          axisLabel: { color: c.axisLabel, fontFamily: "'Outfit', sans-serif" },
        },
        series: [{
          type: 'bar',
          data: data.values,
          itemStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: '#E8785A' },
              { offset: 1, color: '#D4A853' },
            ]),
            borderRadius: [4, 4, 0, 0],
          },
          barMaxWidth: 40,
        }],
      };

    case 'pie':
      return {
        ...baseOption,
        tooltip: {
          trigger: 'item',
          formatter: '{b}: {c} ({d}%)',
          backgroundColor: c.tooltipBg,
          borderColor: c.tooltipBorder,
          textStyle: { color: c.tooltipText, fontFamily: "'Outfit', sans-serif" },
        },
        legend: {
          orient: 'vertical',
          right: 10,
          top: 'center',
          textStyle: { color: c.axisLabel, fontFamily: "'Outfit', sans-serif" },
        },
        series: [{
          type: 'pie',
          radius: ['40%', '70%'],
          center: ['40%', '50%'],
          avoidLabelOverlap: false,
          itemStyle: { borderRadius: 6, borderColor: c.pieBorder, borderWidth: 2 },
          label: { show: false },
          emphasis: {
            label: { show: true, fontSize: 14, fontWeight: 'bold', color: c.labelText },
          },
          data: data.labels?.map((label: string, i: number) => ({
            name: label,
            value: data.values[i],
          })),
          color: WARM_COLORS,
        }],
      };

    case 'scatter':
      return {
        ...baseOption,
        tooltip: {
          trigger: 'item',
          formatter: (params: any) => `${data.xAxis}: ${params.value[0]}<br/>${data.yAxis}: ${params.value[1]}`,
          backgroundColor: c.tooltipBg,
          borderColor: c.tooltipBorder,
          textStyle: { color: c.tooltipText, fontFamily: "'Outfit', sans-serif" },
        },
        xAxis: {
          type: 'value',
          name: data.xAxis,
          axisLine: { lineStyle: { color: c.axisLine } },
          splitLine: { lineStyle: { color: c.splitLine } },
          axisLabel: { color: c.axisLabel, fontFamily: "'Outfit', sans-serif" },
          nameTextStyle: { color: c.axisLabel, fontFamily: "'Outfit', sans-serif" },
        },
        yAxis: {
          type: 'value',
          name: data.yAxis,
          axisLine: { lineStyle: { color: c.axisLine } },
          splitLine: { lineStyle: { color: c.splitLine } },
          axisLabel: { color: c.axisLabel, fontFamily: "'Outfit', sans-serif" },
          nameTextStyle: { color: c.axisLabel, fontFamily: "'Outfit', sans-serif" },
        },
        series: [{
          type: 'scatter',
          data: data.data,
          symbolSize: 6,
          itemStyle: {
            color: new echarts.graphic.RadialGradient(0.5, 0.5, 0.5, [
              { offset: 0, color: 'rgba(232, 120, 90, 0.8)' },
              { offset: 1, color: 'rgba(232, 120, 90, 0.2)' },
            ]),
          },
        }],
      };

    case 'heatmap':
      const labels = data.labels || [];
      const matrix = data.matrix || [];
      const heatData: any[] = [];
      for (let i = 0; i < matrix.length; i++) {
        for (let j = 0; j < matrix[i].length; j++) {
          heatData.push([j, i, matrix[i][j] || 0]);
        }
      }
      return {
        ...baseOption,
        tooltip: {
          formatter: (params: any) => `${labels[params.value[1]]} × ${labels[params.value[0]]}: ${params.value[2]}`,
          backgroundColor: c.tooltipBg,
          borderColor: c.tooltipBorder,
          textStyle: { color: c.tooltipText, fontFamily: "'Outfit', sans-serif" },
        },
        xAxis: {
          type: 'category',
          data: labels,
          axisLine: { lineStyle: { color: c.axisLine } },
          axisLabel: { color: c.axisLabel, rotate: 45, fontFamily: "'Outfit', sans-serif" },
        },
        yAxis: {
          type: 'category',
          data: labels,
          axisLine: { lineStyle: { color: c.axisLine } },
          axisLabel: { color: c.axisLabel, fontFamily: "'Outfit', sans-serif" },
        },
        visualMap: {
          min: -1,
          max: 1,
          calculable: true,
          orient: 'horizontal',
          left: 'center',
          bottom: 0,
          inRange: {
            color: ['#3D2814', '#E8785A', '#D4A853', '#F5F0EB'],
          },
          textStyle: { color: c.axisLabel, fontFamily: "'Outfit', sans-serif" },
        },
        series: [{
          type: 'heatmap',
          data: heatData,
          label: { show: true, fontSize: 10, color: c.labelText },
          emphasis: { itemStyle: { shadowBlur: 10, shadowColor: 'rgba(0, 0, 0, 0.5)' } },
        }],
      };

    case 'histogram':
      return {
        ...baseOption,
        xAxis: {
          type: 'category',
          data: data.labels,
          axisLine: { lineStyle: { color: c.axisLine } },
          axisLabel: { color: c.axisLabel, rotate: 45, fontSize: 10, fontFamily: "'Outfit', sans-serif" },
        },
        yAxis: {
          type: 'value',
          axisLine: { lineStyle: { color: c.axisLine } },
          splitLine: { lineStyle: { color: c.splitLine } },
          axisLabel: { color: c.axisLabel, fontFamily: "'Outfit', sans-serif" },
        },
        series: [{
          type: 'bar',
          data: data.values,
          itemStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: '#D4A853' },
              { offset: 1, color: '#E8785A' },
            ]),
          },
          barMaxWidth: 20,
        }],
      };

    case 'boxplot':
      return {
        ...baseOption,
        tooltip: {
          trigger: 'item',
          backgroundColor: c.tooltipBg,
          borderColor: c.tooltipBorder,
          textStyle: { color: c.tooltipText, fontFamily: "'Outfit', sans-serif" },
        },
        xAxis: {
          type: 'category',
          data: data.categories,
          axisLine: { lineStyle: { color: c.axisLine } },
          axisLabel: { color: c.axisLabel, fontFamily: "'Outfit', sans-serif" },
        },
        yAxis: {
          type: 'value',
          axisLine: { lineStyle: { color: c.axisLine } },
          splitLine: { lineStyle: { color: c.splitLine } },
          axisLabel: { color: c.axisLabel, fontFamily: "'Outfit', sans-serif" },
        },
        series: [{
          type: 'boxplot',
          data: data.data,
          itemStyle: {
            color: 'rgba(232, 120, 90, 0.2)',
            borderColor: '#E8785A',
            borderWidth: 2,
          },
        }],
      };

    default:
      return baseOption;
  }
};
