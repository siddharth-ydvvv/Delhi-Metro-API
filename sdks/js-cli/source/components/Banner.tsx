import React from 'react';
import { Box, Text } from 'ink';
import Gradient from 'ink-gradient';
import BigText from 'ink-big-text';
import { theme } from '../theme.js';

export function Banner() {
  return (
    <Box flexDirection="column" marginBottom={1}>
      <Gradient name="retro">
        <BigText text="Metro Route" font="chrome" />
      </Gradient>
      <Box justifyContent="center" width="100%">
        <Text color={theme.colors.muted}>
          The Ultimate Terminal Interface for Metro Navigation
        </Text>
      </Box>
    </Box>
  );
}
